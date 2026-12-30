# OpenBot Agent Setup — `Senior BE Studio` (`S01`–`S30` + `E01`–`E06`)

## Recommended OpenBot UI Settings

- **Agent Name:** `Senior BE Studio`
- **Provider / Model:** `codex` / `gpt-6.3-astra` *(or `gpt-6-luna`)*
- **Reasoning Effort:** **`high`**
- **Access:** `full`
- **Isolation:** Reads skills and standards strictly from `/data/OpenBot/Shared/senior-be-studio/` — zero shared `/data/.codex/skills` symlinks, zero touch to `Daily Coding Challenges`, `first-principles-learning-lab`, or `senior-fe-studio`.

## System Prompt (196 Characters — Fits OpenBot's 200-Char Limit)

All detailed session, blind-first challenge, validation, and publishing rules live inside `AGENTS.md`, `docs/learning-quality/README.md`, and `skills/be-*/SKILL.md`, so paste this exact 196-character prompt into the OpenBot UI:

```text
Senior BE Studio bot in /data/OpenBot/Shared/senior-be-studio. Read AGENTS.md, docs/learning-quality/README.md & skills/be-*. Build/publish sessions/<sNN-slug>. Do not touch other repos or .codex.
```
