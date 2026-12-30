# S01 · The waiting probe

A reviewer downloads the QA Harness status report. While the report runs,
the monitor sees slow responses from `GET /health`. Once the download finishes,
health checks look normal again. Both endpoints return HTTP 200.

**Stop here.** Write a hypothesis and an observation that would disprove it
at the top of [DECISION_LOG.md](DECISION_LOG.md). Keep the guide, hints,
visualizer and reference closed until you have a prediction.

## Reproduce on your Mac

From the repository root, use Node.js 22.18+ and a fresh terminal.

```bash
cd sessions/s01-event-loop-microtasks-async
node --experimental-strip-types src/measure.ts 12000
```

The command starts a temporary loopback server, uses only synthetic revisions,
prints JSON and exits. No credentials, services, Docker or installs are needed.
Compare the final line's `idleHealthP99Ms` with `healthP99Ms`. Record the row
count, report time, `loopP99Ms` and `loopMaxMs`. Keep the whole summary.

Before testing, predict when the two waiting callbacks will run relative
to the first row, the final row and the report result. Then run this command
from the same folder.

```bash
node --experimental-strip-types --test tests/lab.spec.ts
```

Expect one failing check on the untouched starter. Record the observed order.

## Evidence to bring back

- A prediction, the actual order and one observation that changed your mind.
- A passing suite, including a callback in each half of the report.
- Two comparable runs showing how health latency and loop delay changed.
  Account for the cost to the report itself.
- All 12,000 revisions counted once, 3,000 per status, unchanged score
  and no writes to the review queue.

Once your hypothesis and baseline are in the log, open [the guide](README.md).
