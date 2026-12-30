# {{ID}} Decision Log & Measurements · {{TOPIC}}

> **Workflow:** Fill Section 1 **before** reading `README.md`, hints, or `reference/`. Fill Sections 2–5 after turning [`tests/lab.spec.ts`](tests/lab.spec.ts) green.

---

## 1. Blind Hypothesis *(Record Before Opening `README.md`)*

- **Observed Symptom:** {{CHALLENGE}}
- **My Initial Hypothesis (Root Cause):**
  > _Write 2–4 sentences before opening `README.md`._
- **Falsifiable Measurement That Will Prove/Refute It:**
  > _Example: query count, event-loop p99 lag, heap delta, lock wait graph, or duplicate job count._

---

## 2. Baseline vs After Measurements

> **Required Evidence:** {{EVIDENCE}}

| Metric | Dataset Size / Concurrency | Baseline (Broken) | After Fix | Verification Command |
| :--- | :--- | :--- | :--- | :--- |
| Primary Failure / Correctness Check | TODO: e.g., 2 concurrent reviewers / 200K rows | _Record measured value_ | _Record measured value_ | `node --test {{REL_DIR}}/tests/lab.spec.ts` |
| Latency / Throughput / Query Count | TODO: e.g., 10 vs 100 scenarios | _Record measured value_ | _Record measured value_ | _Record exact command_ |
| Resource / Safety Metric (Heap, Locks, Jobs) | TODO: e.g., RSS MB / stored jobs | _Record measured value_ | _Record measured value_ | _Record exact command_ |

---

## 3. Architectural Decision & Trade-Off Defense

- **Chosen Mechanism:** _Explain why this mechanism enforces the QA Harness invariant._
- **Rejected Alternative:** _Name a plausible alternative and explain why it is weaker here._
- **Condition That Would Reverse This Decision:** _State what workload or product constraint change would make you choose the alternative instead._
- **Rollback / Operational Impact:** _State any write amplification, memory trade-off, migration compatibility, or operational alert to add._

---

## 4. Progressive Hints *(Open Only If Stuck)*

<details>
<summary>Hint 1 — Conceptual Question (No Code Spoilers)</summary>

TODO: Replace with a Socratic question pointing the learner toward the underlying invariant or bottleneck without naming the fix.

</details>

<details>
<summary>Hint 2 — Core Invariant & Boundary</summary>

TODO: Replace with the exact system invariant, constraint, or ordering guarantee that must hold under concurrency or crash.

</details>

<details>
<summary>Hint 3 — Guided Implementation Walkthrough</summary>

TODO: Replace with a concise step-by-step walkthrough (still letting the learner write the code before opening `reference/lab.ts`).

</details>

---

## 5. Cross-Domain Transfer Check

> **Transfer Prompt:** TODO: Replace with a concrete transfer question applying this exact backend mechanism to one of: **seat reservations**, **support-ticket assignment**, or **invoice imports**, with one changed constraint.

- **My Transfer Design Notes:**
  > _Write 4–6 sentences explaining what stays identical, what changes, and which edge case you would test first._
