# {{ID}} Blind Practice Challenge *(Open Before `README.md`)*

> **Independent Practice Rule:** Read ONLY this file first. Do **NOT** open `README.md`, hints in `DECISION_LOG.md`, or `reference/` until you have reproduced the symptom and recorded your hypothesis!

## 1. Observable Symptom (QA Harness Review Queue)

{{CHALLENGE}}

TODO: Replace with concrete synthetic symptom details (request payload, latency/error/data anomaly observed, and exact services involved — zero spoilers naming the fix pattern!).

## 2. Safe Local Reproduction

```bash
# If this session uses Postgres/Redis/RabbitMQ, ensure infra is up from repo root:
docker compose up -d

# Run the failing regression/reproduction test:
node --test {{REL_DIR}}/tests/lab.spec.ts
```

## 3. Observable Evidence of Completion

You are ready to move on **only** when you can demonstrate:
- {{EVIDENCE}}
- A regression test in [`tests/lab.spec.ts`](tests/lab.spec.ts) that **fails** before your fix, **passes** after your fix, and **fails again** if your fix is reverted.
- Before/after measurements recorded in [`DECISION_LOG.md`](DECISION_LOG.md).

## 4. Record Your Hypothesis First

Open [`DECISION_LOG.md`](DECISION_LOG.md) and write down:
1. What you believe is causing the observed failure or bottleneck.
2. What measurement will confirm or refute your hypothesis.
3. Only after recording your hypothesis, open [`README.md`](README.md) or the [Interactive Visualizer](https://vignesh-thangaraj.github.io/senior-be-studio/{{REL_DIR}}/explainer/).
