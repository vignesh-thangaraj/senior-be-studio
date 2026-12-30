# S01 · Investigation notes

## Hypothesis · write before starting

- I think the health request waits for …
- If that is true, I expect …
- I would abandon that explanation if …
- My predicted order for first row, queued callbacks, last row and result is …

**Pause.** Return to [the incident](CHALLENGE.md) to collect evidence before opening the hints.

## Measurements

Use one machine and Node version. Keep other workloads comparable. Run each
variant three times and keep the raw summaries. Pick the middle run by loaded
health p99 for each variant and copy that whole run into the table.

Machine / Node / date …
Workload … 12,000 revisions per report, 8 sequential reports, 16 probes per burst.

| Evidence | Starter | My change | Change removed |
| --- | --- | --- | --- |
| Idle health p99 (ms) | | | |
| Loaded health p99 (ms) | | | |
| Report p99 (ms) | | | |
| Loop samples / p99 / max (ms) | | | |
| Four counts and score | | | |
| Trace and two callback positions | | | |
| Tests passed / total | | | |

- Which observations agree with my hypothesis? Which do I need to explain?
- Which metric is sensitive to sample count? What changed between runs?
- What happened to the slowest report? Would a reviewer accept the cost?

## Decision defense

Sketch the ordering from memory. Identify the first point a waiting request can
make progress. Explain what limits that wait and when the limit could break.

- I chose … because …
- I rejected … because the evidence showed …
- If the cost per revision varied by 100× I would …
- To prove the test is sensitive, I temporarily removed only … and observed …

## Hints · open one at a time

<details><summary>1 · Find the waiting work</summary>

Which two routes share a server? Compare the arrival of a probe with the first
instant its handler can execute. Does HTTP 200 tell you how long it waited?

</details>

<details><summary>2 · Draw the trace</summary>

Mark when the first row queues a microtask and a check callback. Which one
can run if each continuation only schedules another microtask?

</details>

<details><summary>3 · Try a boundary</summary>

Keep one accumulator per report. After a bounded amount of work, try awaiting
the promise form of `setImmediate` from `node:timers/promises`. Test a final
partial group and compare at least two group sizes.

</details>

## Transfer · invoice imports

A large invoice validation run slows the support team's ticket lookup. Some
invoices have one line and others have ten thousand. Predict how a fixed
invoice count could mislead you. Choose a unit of work, design a deterministic
progress test and name two totals that must reconcile after the change.
