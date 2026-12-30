---
name: be-canvas-explainer
description: Build zero-CDN Predict-Run-Explain HTML5 Canvas visualizers (explainer/index.html) and animated inline SVGs (assets/explainer.svg) for backend mechanisms (event loop, backpressure, B+ Tree plans, MVCC/locks, cache stampedes, RabbitMQ/Outbox, graceful shutdown).
example-prompt: "Build the Predict-Run-Explain Canvas explainer/index.html and assets/explainer.svg for s25-transactional-outbox-idempotent-consumers"
---

# Senior BE Predict-Run-Explain Canvas & Inline SVG Craft

Build deterministic, zero-CDN HTML5 `<canvas>` backend visualizers (`explainer/index.html`) and pure-CSS animated SVGs (`assets/explainer.svg`) so Vignesh can visually test backend concurrency, database plans, cache bursts, and broker crashes on custom inputs.

## 1. Mandatory Anatomy of `explainer/index.html`

1. **Custom Input Controls + 3 Distinct Presets (`data-preset`):**
   - Expose key parameters from `simulationSpec` (e.g., concurrency limit, CSV size vs highWaterMark, 200K-row selectivity, simultaneous reviewer versions, cache burst count, tenant RPM limit, broker crash point, active requests at `SIGTERM`).
   - Provide **Typical**, **Worst Case** (naming the stressed metric), and **Edge Case** (boundary/crash trap) presets.
2. **Predict-Before-Reveal Guided Prompt:**
   - Show `Change / Hold Constant / Inspect`, allow entering a 1-line prediction, and compare it against the observed trace summary.
3. **Split Workspace (HiDPI `<canvas>` + Live Code & State Panel):**
   - Left `<canvas>` renders the backend mechanism dynamically with `>= 12px` readable labels.
   - Right panel highlights the active executing code/SQL/protocol step and displays live state metrics (event-loop lag, peak concurrency, heap MB, DB queries, lock holders, outbox status, stored jobs).
4. **Reversible Animation Transport Bar:**
   - `▶ Play / ⏸ Pause` (`requestAnimationFrame` or clean interval), `⏮ Step`, `⏭ Step`, `↻ Replay`, `<input type="range">` timeline scrubber, step counter, and `Speed` (`0.5x`, `1x`, `2x`).
   - Stepping backward or scrubbing MUST keep canvas, code highlight, state table, and narrator 100% consistent.
5. **Reinforcement & Local Self-Assessment:**
   - Never hide behind `<main hidden>`.
   - Include 3–4 misconception checks, Blank-Sheet decision defense (`be_notes_<ID>`), and a **5-tier local self-assessment** (`Recognize / Explain / Predict / Build & Debug / Transfer`) saved under `be_self_assess_<ID>` separately from automated tests.

## 2. Inline Animated SVG (`assets/explainer.svg`)

- Zero `<script>`, pure CSS `@keyframes` or SMIL `<animate>`, zero external URLs, dark card `#0f172a`, 3–15 KB showing a clear failure-vs-fix transition over time inline in GitHub `README.md`.

## 3. Hard Technical Constraints

- Zero external `<script>`, `<link>`, `<img>`, or `@import` CDN URLs.
- Light / Dark theme toggle (`data-theme="dark" | "light"`), responsive `360px`–`1200px`.
- Every inline `<script>` MUST parse cleanly under Node `vm.Script`.
