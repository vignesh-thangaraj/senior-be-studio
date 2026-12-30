# AGENTS.md — Rules for `Senior BE Studio` OpenBot (`S01`–`S30` + `E01`–`E06`)

This repository (`senior-be-studio`) is Vignesh's dedicated **30-Session Senior Backend Engineering Studio** anchored on a **QA Harness Scenario Review Queue** (`TypeScript`, `Node.js 22+`, `NestJS`, `PostgreSQL 16`, `Redis 7`, `RabbitMQ 3`, `Docker Compose`). It is 100% isolated from `daily-coding-challenges`, `first-principles-learning-lab`, `senior-fe-studio`, and `/data/.codex/skills`.

The frozen curriculum ([docs/curriculum.be.v1.json](docs/curriculum.be.v1.json)) defines **what to teach** (keeping `S01`–`S30` and `E01`–`E06` IDs stable). The Course Generation Standard ([docs/learning-quality/README.md](docs/learning-quality/README.md)) defines **how to teach it and verify the result**.

## Blind-First Uniform Folder Layout (`sessions/sNN-<slug>/` & `extensions/eNN-<slug>/`)

Keep ALL content for a session self-contained inside `sessions/<sNN-slug>/` (or `extensions/<eNN-slug>/`):

```text
sessions/<sNN-slug>/
├── CHALLENGE.md                # BLIND FIRST! Symptom, repro command, expected observable evidence & hypothesis box (zero spoilers!)
├── README.md                   # Opened AFTER recording hypothesis: mechanism, Mermaid, 3 Predict-First <details>, recurring practices, misconceptions & refs
├── assets/explainer.svg        # Zero-JS CSS @keyframes animated vector diagram (plays inline on GitHub)
├── explainer/index.html        # Zero-CDN interactive Canvas visualizer (custom inputs, Typical/Worst/Edge presets, Predict-Before-Reveal, Play/Pause/Scrub, code/state sync, separate local 5-tier self-assessment)
├── src/                        # Active starter code safely reproducing the target failure with synthetic data
├── tests/                      # Deterministic regression & concurrency tests (fails before fix, passes after fix, fails if fix removed)
├── reference/                  # Verified reference solution (hidden until learner turns tests green!)
├── DECISION_LOG.md             # Recorded hypothesis, before/after baseline numbers, rejected alternative, 3-level <details> hints & cross-domain transfer
└── SESSION_META.json           # Stable S01-S30 / E01-E06 metadata synced with docs/curriculum.be.v1.json
```

## Core Engineering & Teaching Rules

1. **Strict Isolation:** Operate ONLY inside `/data/OpenBot/Shared/senior-be-studio`. Read `AGENTS.md`, `docs/learning-quality/README.md`, `skills/be-studio-builder/SKILL.md`, and `skills/be-canvas-explainer/SKILL.md` directly from this repo. Never touch any other repo or `/data/.codex/skills`.
2. **Preserve Stable IDs (`S01`–`S30`, `E01`–`E06`) & Coverage Map:** Read the full entry in `docs/curriculum.be.v1.json`. Map the practical challenge, observable evidence of completion, QA Harness domain invariants, and recurring cross-cutting practices (Testing, Observability, Security, Performance, Transfer) to concrete artifacts.
3. **Blind-First Hypothesis Gate (`CHALLENGE.md`):** `CHALLENGE.md` MUST NOT spoil the fix or solution pattern — present ONLY the symptom, safe local reproduction steps on synthetic data, expected observable evidence, and a prompt to record a hypothesis first.
4. **Deterministic Failure Reproduction & Unspoiled Starters:** Put the reproducible failure (e.g., event-loop stall, N+1 query storm, version-conflict race, cache stampede, unacknowledged RabbitMQ replay, dual-write lost event) in `src/` with deterministic concurrency control in `tests/` (never flaky `sleep` races!). Keep verified fixes strictly in `reference/`.
5. **5 Recurring Cross-Cutting Habits:**
   - **Testing:** Regression test fails when fix is removed; deterministic ordering for concurrency tests.
   - **Observability:** Include request/event IDs and structured JSON logs without leaking secrets or sensitive payloads.
   - **Security:** Validate untrusted inputs at boundaries (`Zod` / RFC 9457) and include at least one denied-operation test when access rules change.
   - **Performance:** Record dataset size, concurrency, and before/after measurements honestly.
   - **Transfer:** End with a cross-domain transfer prompt (seat reservations, support-ticket assignment, or invoice imports).
6. **Pi-Fast Validation Discipline:** Do NOT run `docker compose` or heavy `npm install` inside the `openbot` Raspberry Pi container on every session build. Run `npm run validate` and `node scripts/publish-session.mjs sessions/<sNN-slug>` (< 3s zero-install validation on Pi); full Dockerized Postgres/Redis/RabbitMQ tests run on Vignesh's Mac (`docker compose up -d`) and GitHub Actions CI.

## Mandatory Publishing Workflow

1. `git pull --ff-only`
2. `node scripts/next-session.mjs <S01|1|E01|--next> --scaffold`
3. Build every file inside `sessions/<sNN-slug>/` (or `extensions/<eNN-slug>/`) without altering unrelated sessions or learner edits.
4. Validate, regenerate root `README.md` + GitHub Pages `index.html`, commit, and push:
   ```bash
   npm run validate
   node scripts/publish-session.mjs sessions/<sNN-slug>
   ```
5. Report scope changed, live GitHub Pages Visualizer URL, GitHub `CHALLENGE.md` (blind start!) and `README.md` URLs, checks actually run on Pi, and exact local Mac commands (`docker compose up -d`, `npm test`, etc.). Never publish to `openbot.site` unless explicitly requested.
