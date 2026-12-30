---
name: be-curriculum-manager
description: Validate and maintain the frozen 30-session + 6-extension Senior Backend curriculum (docs/curriculum.be.v1.json), learning-quality standard, and isolated be-* OpenBot skills inside senior-be-studio while preserving stable S01-S30 identifiers.
example-prompt: "Validate docs/curriculum.be.v1.json, all be-* skills, and session templates in senior-be-studio"
---

# Senior BE Curriculum & Skill Manager

Use this skill whenever validating or maintaining `docs/curriculum.be.v1.json`, `docs/learning-quality/README.md`, `templates/`, or `skills/be-*/` inside `senior-be-studio`.

## 1. Stable Identifier Protection

`docs/curriculum.be.v1.json` (`v1.0`, 30 sessions `S01`–`S30` + 6 extensions `E01`–`E06`) is **FINAL FROZEN**.
- Keep `S01`–`S30` and `E01`–`E06` identifiers stable even if order is adjusted in a future authorized version bump.
- Never alter `P0`/`P1` counts or drop required fields without explicit user authorization.

## 2. Skill Hygiene & Strict Isolation

- All skills under `skills/` MUST use the `be-*` prefix so they never collide with `daily-coding-challenge`, `fp-*`, or `fe-*`.
- Every `SKILL.md` MUST maintain valid YAML frontmatter (`name` matching folder <= 80 chars, `description` 20..500 chars) and zero local macOS `file://` paths.

## 3. Mandatory Verification

Run from repo root before any commit or push:
```bash
npm run validate
```
This runs `validate-repo.mjs`, `scripts/tests/scripts.test.mjs`, `validate-session.mjs --all`, and `update-portal.mjs --check`.
