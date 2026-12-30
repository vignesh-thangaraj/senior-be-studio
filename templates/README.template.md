# {{ID}} · {{TOPIC}}

> **Phase:** {{PHASE_LABEL}} · **Tier:** `{{TIER}}` · **Shared App:** QA Harness Scenario Review Queue · **Blind Start:** [`CHALLENGE.md`](CHALLENGE.md)

[![Open Interactive Visualizer](https://img.shields.io/badge/▶_Open_Interactive_Visualizer-GitHub_Pages-2563eb?style=for-the-badge)](https://vignesh-thangaraj.github.io/senior-be-studio/{{REL_DIR}}/explainer/)

![Animated Concept Explainer](assets/explainer.svg)

---

## 1. Root Cause & Backend Mechanism

- **Practical Challenge:** {{CHALLENGE}}
- **Observable Evidence Required:** {{EVIDENCE}}
- **Why the Failure Happens:** TODO: Replace with a crisp first-principles explanation of the exact Node.js / NestJS / PostgreSQL / Redis / RabbitMQ / Docker mechanism behind this failure.

---

## 2. QA Harness Architecture & Core Invariants

TODO: Replace with how this mechanism protects the QA Harness Scenario Review Queue invariant (preserving revision history and ensuring exactly one downstream test-generation job per approval).

| Invariant | Why It Must Hold | Where Enforced |
|---|---|---|
| Example invariant | Failure mode if violated | `src/lab.ts` / Postgres constraint / Worker |

```mermaid
flowchart LR
  Client["Reviewer API Client"] --> API["NestJS Review Queue"]
  API --> DB["PostgreSQL 16"]
  API --> Infra["Redis 7 / RabbitMQ 3"]
  Infra --> Worker["Test-Gen Worker"]
```

---

## 3. Predict-First Experiments

> **Visualizer Spec:** {{SIMULATION_SPEC}}

Open the **[Interactive Visualizer](https://vignesh-thangaraj.github.io/senior-be-studio/{{REL_DIR}}/explainer/)** and run these 3 controlled experiments:

### Experiment 1 — Typical Baseline
- **Change / Hold Constant:** Baseline synthetic load.
- **Predict first:** What happens next and which metric confirms why?
<details>
<summary>Reveal expected observation &amp; reasoning</summary>

TODO: Replace with reproducible observation and numbers.

</details>

### Experiment 2 — Worst Case (Stressed Metric)
- **Change / Hold Constant:** Name the single stressed condition and held-constant parameters.
- **Predict first:** Where does the first failure, stall, or corruption appear?
<details>
<summary>Reveal expected observation &amp; reasoning</summary>

TODO: Replace with reproducible failure trace and fix behavior.

</details>

### Experiment 3 — Edge Case / Crash Boundary
- **Change / Hold Constant:** Cross a boundary (tie timestamp, abort mid-flight, crash before ack, stale version).
- **Predict first:** What breaks immediately across this boundary?
<details>
<summary>Reveal expected observation &amp; reasoning</summary>

TODO: Replace with reproducible boundary explanation.

</details>

---

## 4. Code Walkthrough (`src/`, `tests/`, `reference/`)

1. **[`CHALLENGE.md`](CHALLENGE.md)** — Blind symptom & reproduction steps (start here!).
2. **[`src/lab.ts`](src/lab.ts)** — Active starter reproducing the failure on synthetic data.
3. **[`tests/lab.spec.ts`](tests/lab.spec.ts)** — Deterministic regression & concurrency tests (`node --test {{REL_DIR}}/tests/lab.spec.ts`).
4. **[`reference/lab.ts`](reference/lab.ts)** — Verified fix (inspect only after turning tests green).

---

## 5. Five Recurring Backend Practices

- **Testing:** TODO: Replace with how the regression test proves concurrency/failure determinism.
- **Observability:** TODO: Replace with exact `requestId`/`eventId` structured log fields (excluding secrets).
- **Security:** TODO: Replace with boundary validation / denied-operation check.
- **Performance:** TODO: Replace with dataset size, concurrency, and baseline measurement expectations.
- **Transfer:** TODO: Replace with how the exact same mechanism applies to seat reservations, support-ticket assignment, or invoice imports.

---

## 6. Misconceptions & Official References

1. **Misconception 1:** TODO: Replace with plausible misconception → counterexample → corrected mental model.
2. **Misconception 2:** TODO: Replace with plausible misconception → counterexample → corrected mental model.
3. **Misconception 3:** TODO: Replace with plausible misconception → counterexample → corrected mental model.

**Official References:**
- [Node.js Documentation](https://nodejs.org/docs/latest/api/)
- [PostgreSQL 16 Documentation](https://www.postgresql.org/docs/16/)
- [NestJS Documentation](https://docs.nestjs.com/)
