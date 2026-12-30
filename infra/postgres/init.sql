-- QA Harness Scenario Review Queue — Core PostgreSQL 16 Schema (auto-loaded by docker-compose)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  external_source_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, external_source_id)
);

CREATE TABLE IF NOT EXISTS scenario_revisions (
  id TEXT PRIMARY KEY,
  scenario_id TEXT NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
  revision_number INTEGER NOT NULL CHECK (revision_number >= 1),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'revision_requested')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (scenario_id, revision_number)
);

CREATE TABLE IF NOT EXISTS review_decisions (
  id TEXT PRIMARY KEY,
  revision_id TEXT NOT NULL UNIQUE REFERENCES scenario_revisions(id) ON DELETE CASCADE,
  reviewer_id TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected', 'revision_requested')),
  reason TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (decision = 'approved' OR (reason IS NOT NULL AND length(trim(reason)) >= 3))
);

CREATE TABLE IF NOT EXISTS review_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  project_id TEXT NOT NULL,
  revision_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  request_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Guarantees exactly one downstream test-generation job per approved revision, even after retries/replays!
CREATE TABLE IF NOT EXISTS test_generation_jobs (
  id TEXT PRIMARY KEY,
  revision_id TEXT NOT NULL UNIQUE REFERENCES scenario_revisions(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Transactional Outbox table (S25)
CREATE TABLE IF NOT EXISTS outbox_events (
  id TEXT PRIMARY KEY,
  aggregate_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  trace_id TEXT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- API Idempotency store (S23)
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  request_hash TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  response_body JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed two isolated tenant projects for immediate RBAC & review queue testing
INSERT INTO projects (id, name, tenant_id) VALUES
  ('proj-alpha', 'Checkout QA Suite', 'tenant-alpha'),
  ('proj-beta', 'Settlement Risk Suite', 'tenant-beta')
ON CONFLICT (id) DO NOTHING;

INSERT INTO scenarios (id, project_id, title, external_source_id) VALUES
  ('scen-101', 'proj-alpha', 'Card 3DS Timeout Recovery', 'EXT-101'),
  ('scen-102', 'proj-alpha', 'Duplicate Idempotent Refund', 'EXT-102'),
  ('scen-201', 'proj-beta', 'FX Hedge Margin Breach Alert', 'EXT-201')
ON CONFLICT (id) DO NOTHING;

INSERT INTO scenario_revisions (id, scenario_id, revision_number, payload, status, version) VALUES
  ('rev-101-1', 'scen-101', 1, '{"steps": ["init", "3ds_timeout", "verify_no_charge"]}', 'pending', 1),
  ('rev-102-1', 'scen-102', 1, '{"steps": ["refund", "retry_same_key", "assert_single_credit"]}', 'pending', 1),
  ('rev-201-1', 'scen-201', 1, '{"steps": ["spike_fx", "assert_alert_emitted"]}', 'pending', 1)
ON CONFLICT (id) DO NOTHING;
