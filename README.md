# Senior Backend Engineering Studio (`QA Harness Review Queue`)

**30 stable sessions (`S01`–`S30`) · 5 phases · 150 minutes per session · 75 hours of core practice · + 6 on-demand Extensions (`E01`–`E06`)**

> **Goal:** Build, change, and troubleshoot a production backend service independently. Every session anchors on one realistic shared application — a **QA Harness Scenario Review Queue** — where a reviewer can approve a scenario, reject with a reason, or request a revision, and **every approval creates exactly ONE downstream test-generation job, even across retries, broker outages, or worker crashes.**

**Stack:** TypeScript · Node.js (22+) · NestJS · PostgreSQL 16 · Redis 7 · RabbitMQ 3 · Docker Compose

---

## Live Studio Progress

<!-- BE_STATS_START -->
**Published Sessions:** 1 / 30 · **Core (`P0`):** 1 / 25 · **Depth (`P1`):** 0 / 5 · **Extensions (`E01`–`E06`):** 0 / 6 · **Last Updated:** 2026-12-30
<!-- BE_STATS_END -->

<!-- BE_INDEX_START -->
| ID | Phase | Tier | Session | Live Visualizer | Studio Links |
| :---: | :---: | :---: | :--- | :---: | :--- |
| **S01** | P1 | `P0` | Event loop, microtasks and asynchronous execution | [▶ Launch](https://vignesh-thangaraj.github.io/senior-be-studio/sessions/s01-event-loop-microtasks-async/explainer/) | [Blind Challenge](sessions/s01-event-loop-microtasks-async/CHALLENGE.md) · [Guide](sessions/s01-event-loop-microtasks-async/README.md) · [Decision Log](sessions/s01-event-loop-microtasks-async/DECISION_LOG.md) |
<!-- BE_INDEX_END -->

---

## Docker Compose Prerequisites & Deployment

One `docker-compose.yml` provisions all backend prerequisites and deploys the containerized API + worker with healthchecks and graceful shutdown:

| Command | Services Started | When to Use |
| :--- | :--- | :--- |
| `docker compose up -d` | **PostgreSQL 16** (`:5432`, auto-loaded `infra/postgres/init.sql`) + **Redis 7** (`:6379`) + **RabbitMQ 3** (`:5672` & UI `:15672`) | Daily sessions (`S01`–`S26`) while running NestJS locally with hot-reload (`npm run dev`) |
| `docker compose --profile app up --build` | Infra + containerized **NestJS `review-queue-api` (`:3000`)** + **`review-queue-worker`** | Full Docker deploy, `S28` graceful `SIGTERM` drain, `S29`/`S30` drills |
| `docker compose --profile observability up -d` | Adds **Jaeger / OTLP** (`:16686` UI + `:4318` OTLP HTTP) | `S27` OpenTelemetry end-to-end distributed tracing |
| `docker compose down -v` | Resets all containers & volumes cleanly | Empty-database migration & synthetic seed rehearsals |

---

## Blind-First Uniform Folder Layout (`sessions/sNN-<slug>/`)

> [!IMPORTANT]
> **Independent Practice Rule:** Open **`CHALLENGE.md` FIRST** — it reveals ONLY the symptom, reproduction command, and expected observable behaviour. Record your hypothesis in `DECISION_LOG.md` **before** opening `README.md`, hints, or `reference/`.

```text
senior-be-studio/
├── docker-compose.yml                  # Postgres 16 + Redis 7 + RabbitMQ 3 + --profile app + --profile observability
├── infra/postgres/init.sql             # Core QA Harness relational schema, constraints, outbox & idempotency tables
├── packages/
│   ├── domain/                         # Pure TS QA Harness review lifecycle (zero NestJS/HTTP dependencies)
│   └── contracts/                      # Shared Zod + RFC 9457 Problem Details API contracts
├── apps/
│   └── review-queue/                   # Shared NestJS QA Harness API + Outbox Worker + multi-stage Dockerfile
├── docs/
│   ├── curriculum.be.v1.json           # Frozen S01-S30 + E01-E06 machine-readable curriculum + BE-01..BE-16 map
│   └── learning-quality/README.md      # Hypothesis-first + Proof-of-Depth teaching & verification standard
├── skills/                             # Isolated be-* OpenBot skills (zero touch to other repos or /data/.codex/skills)
├── scripts/                            # Scaffolder, validator, portal generator & publisher (< 3s on coding-pi!)
├── sessions/                           # Uniform 1 folder per session (`s01-event-loop` .. `s30-incident-response`)
│   └── s17-concurrent-writes-locking/
│       ├── CHALLENGE.md                # OPEN FIRST (Blind!): symptom, repro command, expected evidence & hypothesis box
│       ├── README.md                   # Open AFTER hypothesis: mechanism, Mermaid, 3 Predict-First experiments & refs
│       ├── assets/explainer.svg        # Animated zero-JS inline SVG on GitHub
│       ├── explainer/index.html        # Zero-CDN interactive Canvas visualizer (GitHub Pages + local self-assessment)
│       ├── src/                        # Starter code safely reproducing the failure on synthetic data
│       ├── tests/                      # Deterministic regression & concurrency tests (fail before fix -> GREEN)
│       ├── reference/                  # Verified solution (keep hidden until green!)
│       ├── DECISION_LOG.md             # Hypothesis, baseline vs after numbers, rejected alternative, 3-level hints & transfer
│       └── SESSION_META.json           # Stable S01-S30 metadata
└── extensions/                         # On-demand role-triggered extensions (`e01-protocols` .. `e06-advanced-resilience`)
```

---

## Complete 30-Session Roadmap (`S01`–`S30`)

*Keep `S01`–`S30` identifiers stable when reordering. Start with `P0` (25 core sessions) for interview readiness and pull `P1` (5 depth sessions) and `E01`–`E06` extensions as needed.*

### Phase 1 — Node.js & Application Fundamentals (`S01`–`S05`)
| ID | Tier | Topic | Practical Challenge | Evidence of Completion |
| :---: | :---: | :--- | :--- | :--- |
| **S01** | `P0` | Event loop, microtasks & async execution | Investigate why a health endpoint stalls during a report request | Predict execution order; compare event-loop delay before vs after |
| **S02** | `P0` | Promises, bounded concurrency & cancellation | Process 1,000 mock lookups without overwhelming a dependency | Record peak concurrency, cancel mid-batch, verify 0 new work starts |
| **S03** | `P0` | Streams, pipelines & backpressure | Import a large CSV into a slow destination | Compare memory across 2 input sizes; reconcile accepted/rejected counts |
| **S04** | `P1` | Worker threads, CPU profiling & memory diagnostics | Find cause of rising latency during repeated exports | Justify fix with CPU profile or heap snapshot; repeat workload |
| **S05** | `P0` | TypeScript, domain modelling & business rules | Implement review lifecycle independently of NestJS | Reject invalid transition, preserve prior revisions, test w/o HTTP |

### Phase 2 — HTTP, NestJS & API Design (`S06`–`S11`)
| ID | Tier | Topic | Practical Challenge | Evidence of Completion |
| :---: | :---: | :--- | :--- | :--- |
| **S06** | `P1` | HTTP lifecycle, headers, methods & status codes | Build one review endpoint in plain Node.js | Demonstrate success, malformed input (`400`) & unsupported method (`405`) |
| **S07** | `P0` | NestJS modules, DI scopes & boundaries | Refactor controller mixing HTTP, business rules & persistence | Swap repository implementation without changing business rules |
| **S08** | `P0` | Runtime validation, exceptions & API contracts | Make inconsistent API failures predictable for clients | Contract tests distinguish invalid input, `404` & `409` via **RFC 9457** |
| **S09** | `P0` | Filtering, sorting, pagination & API evolution | Keep review list navigable when timestamps tie & new rows arrive | Page fixed set with 0 repeats + demonstrate older-client compatibility |
| **S10** | `P0` | Authentication, sessions, JWTs & expiry | Add sign-in & sign-out with one chosen auth model | Test expiry & logout; explain how the alternative handles revocation |
| **S11** | `P0` | Authorization, RBAC & tenant isolation | Restrict reads & approvals by project membership & role | Verify allowed & denied ops across 2 projects via direct API calls |

### Phase 3 — PostgreSQL & Data Integrity (`S12`–`S19`)
| ID | Tier | Topic | Practical Challenge | Evidence of Completion |
| :---: | :---: | :--- | :--- | :--- |
| **S12** | `P0` | Relational modelling, keys & constraints | Model projects, scenarios, revisions & decisions | Migrate empty DB; show invalid records DB rejects independently of API |
| **S13** | `P0` | Joins, aggregation, CTEs & window functions | Report pending counts & latest revision per scenario | Include projects w/ 0 pending reviews; resolve tied timestamps consistently |
| **S14** | `P0` | ORM behaviour, generated SQL & N+1 queries | Investigate why listing more scenarios triggers more DB calls | Compare query counts for 10 vs 100 scenarios; verify identical response |
| **S15** | `P0` | Indexes, selectivity & execution plans | Investigate slow pending-review query on 200,000 seeded rows | Compare plans, buffers & latency; explain write cost of any new index |
| **S16** | `P0` | Transactions, isolation levels & MVCC | Save a decision and its audit history together | Force audit write to fail; prove no partial decision survives |
| **S17** | `P0` | Concurrent writes, optimistic locking & row locks | Let 2 reviewers decide the same revision simultaneously | Force same observed version; verify 1 winner, 1 conflict, 1 decision |
| **S18** | `P0` | Deadlocks, lock waits & connection pools | Diagnose why requests queue while DB CPU stays low | Distinguish pool wait vs lock wait; verify recovery under same load |
| **S19** | `P1` | Schema migrations & backward compatibility | Introduce required field while old & new app versions coexist | Run both versions during migration; demonstrate safe rollback before drop |

### Phase 4 — Reliability & Distributed Applications (`S20`–`S26`)
| ID | Tier | Topic | Practical Challenge | Evidence of Completion |
| :---: | :---: | :--- | :--- | :--- |
| **S20** | `P0` | Redis caching, invalidation & cache stampedes | Handle burst of requests for expired dashboard summary | Count DB calls during burst; verify new decision visible in freshness window |
| **S21** | `P0` | Rate limiting & resource protection | Keep one busy tenant from consuming all capacity | Exercise 2 tenants concurrently; verify limit, retry guidance & tenant 2 SLA |
| **S22** | `P0` | Timeouts, retries, jitter, circuit breakers & bulkheads | Keep API responsive while downstream service slows down | Measure total wait & retries; show recovery & justify each control |
| **S23** | `P0` | API idempotency & ambiguous timeouts | Lose response to committed approval, then retry | Matching retry returns original result; changed payload w/ same key rejected |
| **S24** | `P0` | RabbitMQ, acknowledgements, redelivery & DLQ | Crash worker after storing job but before `ack` | Replay delivery → 1 stored job; invalid message routes to DLQ |
| **S25** | `P0` | Transactional outbox, publisher confirms & idempotent consumers | Stop broker during approval, then interrupt relay after publish | Recover pending event; duplicate deliveries leave 1 job per approval |
| **S26** | `P1` | Webhooks, enterprise APIs & resumable imports | Resume paginated external sync after crash + repeated webhook | Reconcile source IDs, show checkpoint, isolate malformed rows w/ 0 dupes |

### Phase 5 — Production Engineering & Assessment (`S27`–`S30`)
| ID | Tier | Topic | Practical Challenge | Evidence of Completion |
| :---: | :---: | :--- | :--- | :--- |
| **S27** | `P0` | Structured logs, OpenTelemetry, metrics & SLOs | Diagnose hidden latency regression | Trace 1 approval across API, DB & worker; confirm bottleneck w/ 2nd metric |
| **S28** | `P0` | Docker, configuration, readiness & graceful shutdown | Boot clean stack, then stop API during active requests | Fail fast on bad config; account for every in-flight request on shutdown |
| **S29** | `P1` | Security review, CI/CD & release rollback | Review permission change & rehearse failed release | CI catches permission regression; rollback restores access & stored data |
| **S30** | `P0` | Independent incident response & machine coding | Diagnose unfamiliar fault + implement small change under clock | Working change, regression test, incident summary & 5-min design defense |

---

## Daily 150-Minute Practice Cadence & Recurring Habits

| Mins | Activity |
| ---: | :--- |
| **10** | Reconstruct yesterday's solution from memory |
| **25** | Study the mechanism and predict what will happen |
| **15** | Reproduce the issue (`CHALLENGE.md`) and record a baseline |
| **60** | Investigate and implement independently |
| **20** | Run regression tests and compare evidence |
| **10** | Defend one decision and explain a rejected alternative (`DECISION_LOG.md`) |
| **10** | Apply to an unfamiliar input or transfer domain (seat reservations, support tickets, invoice imports) |

---

## Role-Triggered Extension Track (`E01`–`E06`)

| ID | Area | Topics | Bring Forward When… |
| :---: | :--- | :--- | :--- |
| **E01** | Protocols | SSE, WebSockets, GraphQL + DataLoader, gRPC + Protobuf | Product needs live push, flexible queries, or typed RPC |
| **E02** | Enterprise identity | OAuth2 Auth Code + PKCE, OIDC, refresh rotation, SAML | Customer requires federated SSO |
| **E03** | Database internals | `VACUUM`, GIN/partial/covering indexes, Postgres RLS, PgBouncer | Measured workload or strict multi-tenancy demands deeper DB work |
| **E04** | Messaging & distributed | Kafka partitions/offsets/groups, Sagas, replication lag, leases/fencing tokens, consistent hashing | Design requires replay, cross-service coordination, or sharding |
| **E05** | Infrastructure | K8s probes/HPA, Nginx/Envoy proxies, TLS & mTLS | Deployment or integration requires operational troubleshooting |
| **E06** | Advanced resilience | Distributed Redis Lua rate limiting, hot keys, multi-instance cache sync | Single-node controls stop meeting workload scale |

## Bot Isolation

- **Dedicated OpenBot Agent:** **`Senior BE Studio`** (`Reasoning Effort = high`) running strictly inside `/data/OpenBot/Shared/senior-be-studio` with its own scoped GitHub deploy key (`/data/.ssh/senior_be_studio_deploy_key`).
- **Zero Cross-Bot Touch:** Never modifies `Daily Coding Challenges`, `first-principles-learning-lab`, `senior-fe-studio`, or `/data/.codex/skills`.
