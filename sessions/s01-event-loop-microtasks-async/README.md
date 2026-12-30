# S01 · Event loop, microtasks and asynchronous execution

**Phase 1 · Node.js and application fundamentals · P0 · BE-01 · 150 minutes**

Start with [the incident](CHALLENGE.md). Record a hypothesis, prediction and
baseline in [your decision log](DECISION_LOG.md) before reading further.

## 1. Why a tiny endpoint can take hundreds of milliseconds

The health handler sends eleven bytes. It still has to get a turn.

A report request puts `report()` on the server's JavaScript call stack. Each
revision adds one count and runs 4,096 synthetic scoring steps. At 12,000
revisions that is **49,152,000 steps** in one call. While it runs, a health
request can reach the machine and wait for JavaScript to handle it.

The function is declared `async`. Its body runs until it suspends or returns.
In the starter, every row has already been counted by the time the caller
gets its promise. Moving the same work into a chain of settled promises
creates more **microtasks**. Node drains these continuations before returning
to ordinary event-loop work. If each one queues the next, I/O still waits.

The **poll** phase handles ready I/O. The **check** phase runs immediates.
A callback that queues another immediate during check leaves that new callback
for a subsequent iteration. This gives other work opportunities to run.
A **timer** becomes eligible at its threshold, but it cannot interrupt a
running callback. Avoid predicting a universal order between a top-level
zero-delay timeout and an immediate.

![One continuous report versus six shorter calls, with health reply times](assets/explainer.svg)

The drawing models CPU time only. The lab measures real loopback HTTP.

## 2. One server, two routes

```mermaid
flowchart LR
    C["Independent load generator"] -->|"GET /report"| R
    C -->|"GET /health × 16"| H
    subgraph S["One Node.js server thread"]
      R["Report handler"] --> J["Shared JS execution"]
      H["Health handler"] --> J
      J --> A["Status totals and score"]
      J --> B["Health response"]
      T["Delay monitor"] -.-> J
    end
    R -.->|"Start signal with request ID"| C
```

The server lives in a worker thread so the client can still send probes during
a stall. **Both handlers share that server thread.** The client waits for the
report start signal before launching each burst. Scheduling can still affect
how many probes overlap. No sleep sets the ordering of the regression test.

The report reads synthetic revisions and never makes decisions. It counts
`pending`, `approved`, `rejected` and `revision_requested` once per revision.
An approved revision already has its downstream job in the domain model.
Reading it must create zero additional jobs. This lab has no write or enqueue
path. It does not test broker delivery.

## 3. Predict first, then run

[Open the interactive trace](https://vignesh-thangaraj.github.io/senior-be-studio/sessions/s01-event-loop-microtasks-async/explainer/)
or open `explainer/index.html` locally. Enter a prediction, reveal the trace,
then step back to the point where the timer first becomes eligible.

The model starts work in **check**, charges only CPU time, and admits one
probe at the end of each millisecond. At a loop boundary it handles a due timer
and drains waiting probes before the next check. The real HTTP handler starts
in an I/O callback. Its first immediate can run before the next poll, so the
model's exact reply times are illustrative.

**Typical.** With 24 ms of work and a timer due at 3 ms, predict the first
reply with 4 ms slices. Halve the slice while keeping everything else fixed.

<details><summary>Reveal the two traces</summary>

At 4 ms the first four probes have waited 3, 2, 1 and 0 ms. The timer is
1 ms late. At 2 ms the first pair has waited 1 and 0 ms. The timer still
fires at 4 ms. A better first reply need not change every metric.

</details>

**Worst case.** Switch to a continuous 120 ms call. Will the slowest wait
equal the 99th percentile? Predict the timer delay as well.

<details><summary>Reveal the tail calculation</summary>

The first probe arrives at 1 ms and waits 119 ms. All 120 replies arrive at
120 ms. Sorted waits run from 0 to 119 ms. Nearest-rank p99 picks position
119, which is 118 ms. The timer due at 3 ms is 117 ms late.

</details>

**Edge case.** Restore 24 ms of work in 4 ms slices. Resume through an
already resolved promise. Can poll answer after the first slice?

<details><summary>Reveal why the queue matters</summary>

Each continuation runs as a microtask and schedules more work before poll.
The first reply is at 24 ms, p99 is 23 ms and the timer is 21 ms late.
Switch only the scheduling mode back to check and trace the first divergence.

</details>

## 4. Investigate, implement and prove

Use the session directory and Node.js 22.18+ throughout. The commands execute
TypeScript directly. They require no packages or Docker.

1. **10 min** · Reconstruct the request path from memory and write your hypothesis.
2. **25 min** · Predict the order in [trace.ts](src/trace.ts), then try the model.
3. **15 min** · Keep your original baseline. Repeat the same workload to see noise.
4. **60 min** · Edit [src/lab.ts](src/lab.ts) only. Preserve the function signature,
   scoring work, row order and per-row observer. Keep state local to each call.
   Try two work budgets and explain which cost you can bound.
5. **20 min** · Run the commands below. Temporarily remove your scheduling change,
   confirm the same regression returns, then reapply it and rerun.
6. **10 min** · Defend the change and reject one alternative with evidence.
7. **10 min** · Complete the invoice transfer in [DECISION_LOG.md](DECISION_LOG.md).

```bash
node --experimental-strip-types --test tests/lab.spec.ts
node --experimental-strip-types src/measure.ts 12000
```

[The test suite](tests/lab.spec.ts) queues a microtask on row 1 and check
callbacks on rows 1 and 512. In the starter the last row runs before the
microtask. The caller's `done` marker follows that microtask. Both check
callbacks see 1,024 rows. For a passing run, the first must see fewer than
512 and the second fewer than 1,024. A single pause at the end cannot pass.
The check callback is a progress witness. Confirm actual HTTP behavior with
[the separate measurement harness](src/measure.ts).

<details><summary>After your own suite passes · compare with the reference</summary>

[The reference](reference/lab.ts) gives control back after each 128 rows
except the final group. This works for equal-cost synthetic rows. A single
expensive row can still dominate. For variable costs, measure elapsed time
within the loop or move expensive operations to a bounded worker pool and
account for queueing and data transfer.

```bash
S01_TARGET=reference node --experimental-strip-types --test tests/lab.spec.ts
S01_TARGET=reference node --experimental-strip-types src/measure.ts 12000
```

The reference trace records check callbacks at 128 and 512. Other passing
budgets can produce different positions.

</details>

## 5. Five recurring practices

- **Testing.** Cover zero rows, an uneven tail, concurrent reports, invalid
  requests and both callback positions. Keep elapsed time out of assertions.
- **Observability.** Match the report's server-generated `x-request-id` with
  the start signal and JSON round log. Compare the client round trip with
  the server delay histogram. They measure different parts of the incident.
- **Security.** Only exact GET routes are accepted on loopback. The row count
  comes from a bounded local integer, never an HTTP query. Check 404 and
  405 problem responses. Keep arbitrary URLs and payloads out of logs.
- **Performance.** Use the same input, probe count and machine. Include
  report cost, the histogram sample count and the maximum alongside p99.
- **Transfer.** For invoice validation, decide whether to count invoices,
  lines or time. Explain how one huge invoice affects your bound.

<details><summary>Measured example · compare after collecting your own numbers</summary>

Linux ARM64, Node.js 22.24.0. Three alternating runs per implementation.
Each column shows the complete run with the middle loaded health p99.
Each run used 8 sequential reports of 12,000 rows with 16 probes per report,
and an equal number of idle probes after one warm-up burst.

| Measurement | Starter | Reference |
| --- | ---: | ---: |
| Idle health p99, ms | 58.64 | 27.28 |
| Loaded health p99, ms | 308.17 | 13.75 |
| Report p99, ms | 304.51 | 311.34 |
| Loop samples | 44 | 690 |
| Loop p99, ms | 302.25 | 7.04 |
| Loop max, ms | 302.25 | 7.81 |
| Each of four status counts | 3,000 | 3,000 |
| Score | 1,103,214,960 | 1,103,214,960 |

Health improved while the slowest report cost 6.83 ms more. At eight reports
nearest-rank p99 is the maximum. The client includes connection and scheduling
costs. Idle probes run first, so a lower loaded figure cannot establish that
load helps. The server samples delay with a 1 ms resolution and converts
nanoseconds to milliseconds. A long stall also suppresses samples. These
numbers describe one machine and include warm-up effects.

</details>

## 6. Misconceptions and official references

| Claim | Counterexample to try |
| --- | --- |
| An async function starts in the background. | Inspect the starter's last row relative to the first microtask. |
| Every await makes room for I/O. | Compare the two 4 ms slice modes. |
| A timer fires exactly on schedule. | Put its threshold inside a continuous call. |
| Faster health checks prove higher throughput. | Compare the report times and the unchanged scoring work. |

Node.js documents [the event loop and check phase](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick),
[the microtask queue](https://nodejs.org/api/process.html#when-to-use-queuemicrotask-vs-processnexttick),
[promise-based timers](https://nodejs.org/api/timers.html#timerspromisessetimmediatevalue-options),
[monitorEventLoopDelay](https://nodejs.org/api/perf_hooks.html#perf_hooksmonitoreventloopdelayoptions)
and [running TypeScript directly](https://nodejs.org/en/learn/typescript/run-natively).
