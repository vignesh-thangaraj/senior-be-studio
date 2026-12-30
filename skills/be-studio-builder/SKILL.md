---
name: be-studio-builder
description: Build and publish any session (S01-S30) or extension (E01-E06) in Vignesh's Senior Backend Engineering Studio (QA Harness Scenario Review Queue using TypeScript, Node.js, NestJS, PostgreSQL, Redis, RabbitMQ, and Docker Compose) inside blind-first uniform folders.
example-prompt: "Build S01 (Event loop, microtasks and asynchronous execution) in senior-be-studio and push to GitHub"
---

# Senior BE Studio — Blind-First Backend Session Builder (`S01`–`S30` + `E01`–`E06`)

Build and publish one session (`S01`–`S30`) or extension (`E01`–`E06`) from `docs/curriculum.be.v1.json` into `https://github.com/vignesh-thangaraj/senior-be-studio`, strictly following **`AGENTS.md`** and **`docs/learning-quality/README.md`**.

> **Strict Isolation:** Operate ONLY inside `/data/OpenBot/Shared/senior-be-studio`. Never touch `daily-coding-challenges`, `first-principles-learning-lab`, `senior-fe-studio`, or `/data/.codex/skills`.

---

## 0. Read Complete Entry & Coverage Map First

1. Run `git pull --ff-only` and inspect the full entry via `node scripts/next-session.mjs <S01|1|E01|--next>`.
2. Preserve stable IDs (`S01`–`S30` / `E01`–`E06`), phase, tier, slug, practical challenge, and observable evidence of completion.
3. Ground the challenge in the **QA Harness Scenario Review Queue** (using safe synthetic data & fake runner) and incorporate all 5 recurring habits: **Testing**, **Observability**, **Security**, **Performance**, and **Cross-Domain Transfer**.

---

## 1. Scaffold the Uniform Session Folder

```bash
cd /data/OpenBot/Shared/senior-be-studio
node scripts/next-session.mjs "<S01|1|E01|--next>" --scaffold
```

---

## 2. Build All Files Inside `sessions/<sNN-slug>/` (or `extensions/<eNN-slug>/`)

1. **`CHALLENGE.md` (OPEN FIRST — Zero Spoilers!):**
   - Present ONLY the observable symptom, exact local reproduction command on synthetic data, expected observable evidence of completion, and a prompt to record a hypothesis in `DECISION_LOG.md`.
   - Do **NOT** leak the solution mechanism or hints inside `CHALLENGE.md`.
2. **`README.md` (Open AFTER Hypothesis) + `assets/explainer.svg`:**
   - Single cohesive guide with 6 sections: *(1) Root Cause & Mechanism → (2) QA Harness Architecture & Invariants (with ```` ```mermaid ````) → (3) 3 Predict-First `<details>` Experiments (Typical, Worst Case, Edge Case) → (4) Code Walkthrough (`src/`, `tests/`, `reference/`) → (5) Five Recurring Practices Check (Testing, Observability, Security, Performance, Transfer) → (6) 3–5 Misconceptions & Official References*.
3. **`explainer/index.html`:**
   - Follow `skills/be-canvas-explainer/SKILL.md` (zero-CDN HTML5 `<canvas>`, custom inputs, Typical/Worst/Edge presets, Predict-Before-Reveal, reversible Play/Pause/Scrub, code & state sync, local 5-tier self-assessment `be_self_assess_<ID>`). Never hide behind `<main hidden>`.
4. **`src/` + `tests/` + `reference/`:**
   - `src/lab.ts`: Active starter safely reproducing the target failure with synthetic data (never leak the solution!).
   - `tests/lab.spec.ts`: Deterministic regression & concurrency test that FAILS on `src/lab.ts`, PASSES when fixed (verified conceptually against `reference/lab.ts`), and FAILS again if the fix is removed. Control concurrent ordering explicitly (no flaky timing sleeps).
   - `reference/lab.ts`: Verified clean solution (hidden until the learner turns tests green).
5. **`DECISION_LOG.md`:**
   - Hypothesis box, baseline vs after numbers table (dataset size, concurrency, latency/DB calls), defended decision & rejected alternative, **3-level progressive hints (`<details>`)**, and a **cross-domain transfer exercise** (seat reservations, support-ticket assignment, or invoice imports).

---

## 3. Validate, Publish & Reply (Pi-Fast Discipline)

Do **NOT** launch `docker compose` or heavy `npm install` inside the Raspberry Pi `openbot` container. Validate and publish cleanly from repo root:
```bash
npm run validate
node scripts/publish-session.mjs sessions/<sNN-slug>
```

Reply concisely with:
- **Scope Changed:** session built + updated portal/README
- **Blind Start Link (`CHALLENGE.md`):** `https://github.com/vignesh-thangaraj/senior-be-studio/blob/main/sessions/<sNN-slug>/CHALLENGE.md`
- **Live Interactive Visualizer (GitHub Pages):** `https://vignesh-thangaraj.github.io/senior-be-studio/sessions/<sNN-slug>/explainer/`
- **Deep Guide (`README.md`, open after hypothesis):** `https://github.com/vignesh-thangaraj/senior-be-studio/tree/main/sessions/<sNN-slug>`
- **Checks Actually Run on Pi:** `npm run validate` and `publish-session.mjs` (noting real Postgres/Redis/RabbitMQ tests run on Mac via `docker compose up -d`)
- **Local Mac Commands:** `git pull`, `docker compose up -d` (if infra needed), and exact test command for the session.
