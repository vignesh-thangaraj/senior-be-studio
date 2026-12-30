# Senior Backend Course Generation Standard (`S01`–`S30` + `E01`–`E06`)

This standard defines **how** every session in `senior-be-studio` teaches, reproduces failures safely on synthetic data, and proves completion. The frozen curriculum ([../curriculum.be.v1.json](../curriculum.be.v1.json)) defines **what to teach** with stable `S01`–`S30` and `E01`–`E06` identifiers.

**Status** — Active standard enforced by `AGENTS.md`, `AGENT_SETUP.md`, `skills/be-*`, `templates/`, `scripts/next-session.mjs`, and `scripts/validate-session.mjs`.

## 1. Blind-First Independent Practice Contract

Every session follows a strict **Hypothesis → Reproduce → Fix → Prove → Defend → Transfer** loop:
1. **`CHALLENGE.md` (Open First — Zero Spoilers):** States ONLY the observable production symptom in the **QA Harness Scenario Review Queue**, exact safe reproduction steps (synthetic data / fake runner), expected observable evidence of completion, and a space to record a hypothesis before opening `README.md`.
2. **`README.md` (Open After Hypothesis):** Explains the underlying Node.js / NestJS / PostgreSQL / Redis / RabbitMQ / Docker mechanism, includes a Mermaid architecture diagram, 3 Predict-First `<details>` experiments (Typical, Worst Case, Edge Case), 3–5 misconceptions with counterexamples, and canonical official references.
3. **`explainer/index.html` + `assets/explainer.svg`:** Zero-CDN HTML5 `<canvas>` visual model of the mechanism (Event loop queues, Bounded concurrency pool, B+ Tree buffers, MVCC/lock race, Cache stampede coalescing, RabbitMQ + Outbox crash recovery, Graceful shutdown drain) with custom inputs, Typical/Worst/Edge presets, Predict-Before-Reveal, reversible Play/Pause/Scrub, code/state sync, and local 5-tier self-assessment (`be_self_assess_<ID>`) kept separate from automated test results.
4. **`src/` + `tests/` + `reference/`:** Starter code safely reproduces the failure; deterministic tests (explicit synchronization for concurrency races, never fragile sleep timers!) fail before the fix, pass after the fix, and fail again if the fix is removed. Keep verified fixes strictly inside `reference/`.
5. **`DECISION_LOG.md`:** Captures learner hypothesis, dataset size + concurrency + before/after baseline numbers, defended choice + rejected alternative, **3-level progressive hints (`<details>`)**, and a **cross-domain transfer exercise** (seat reservations, support-ticket assignment, or invoice imports).

## 2. Five Recurring Cross-Cutting Habits

- **Testing:** Regression test fails when the fix is removed; deterministic ordering for race reproduction.
- **Observability:** Request IDs and structured JSON logs from the first endpoint; event/trace IDs carried into the worker; zero secrets in logs.
- **Security:** Validate untrusted inputs at boundaries (`Zod` + RFC 9457 Problem Details); include a denied-operation test whenever access rules change.
- **Performance:** Record dataset size, concurrency, and baseline vs after numbers honestly — even when an optimization shows minimal gain.
- **Transfer:** Re-apply the mechanism to an unfamiliar domain (seat reservations, support-ticket assignment, or invoice imports).

## 3. Pi vs Mac/CI Verification Split

- **On `coding-pi` (`openbot`):** `npm run validate` and `node scripts/publish-session.mjs sessions/<sNN-slug>` verify curriculum parity, blind-challenge hygiene, README structure, animated SVG, `explainer/index.html` syntax (`vm.Script`) + presets/Predict/Self-Assessment, starter/test/reference files, and GitHub Pages portal in < 3 seconds without running Docker containers.
- **On Mac & CI:** Run `docker compose up -d` (Postgres 16 + Redis 7 + RabbitMQ 3), `docker compose --profile app up --build`, `npm run test:domain`, and session integration/concurrency suites directly against real infrastructure!
