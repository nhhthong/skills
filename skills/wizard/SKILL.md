---
name: wizard
description: Generate an interactive Node script walking a human through manual setup or cutover steps.
disable-model-invocation: true
---

# Wizard

A **wizard** is a TypeScript script run with `node` that walks a human step by step through manual procedures (third-party dashboards, credentials, CI secrets, one-off migrations or cutovers). [scripts/template.mts](scripts/template.mts) already solves the UX (stage progress, confirmation gates, cross-platform URL opening including WSL, hidden secret entry, idempotent `.env` upserts, `gh secret`/`gh variable` writes, summary). **Your job is only to scope the procedure and author its stages.** Never edit the library above the `STAGES` marker.

Wizards are ephemeral by default (saved to a scratch or `scripts/` path and deleted after use); commit only when the user wants a repeatable setup script.

## Process

### 1. Scope the procedure

Read the repo first (`.env*`, `README`, `docker-compose*`, framework configs, `.github/workflows/*` for `secrets.*`/`vars.*`, or current vs target state for a migration). Show the ordered stages and captured values; ask only when order or a value's source is ambiguous.

**Done when:** every stage is named in order, and each captured value has (a) its source, (b) its destination (`.env`, GitHub secret/var, both, or pure action), and (c) secret vs public classification.

### 2. Map each stage's journey

Write the exact human path for each stage: URL to open, clicks to make, value to copy, and destination variable. If you do not know the current UI or command, check docs or ask rather than inventing steps.

**Done when:** a stranger could follow every stage without guessing.

### 3. Author the wizard

Copy `scripts/template.mts` to the target path and replace the example stages in dependency order. Set `totalStages` to the number of stages written. Available helpers (all input helpers are `await`ed):
- **Flow:** `banner`, `stage`, `pause`, `confirm`, `finish`
- **Output:** `say`, `step`, `note`, `warn`, `openUrl`
- **Values & targets:** `ask`, `askSecret`, `get`, `writeEnv`, `setSecret`, `setVar`

Hold the template's bar: open the URL before asking for its value, use `askSecret` for secrets, `writeEnv` for local persisted values, `setSecret`/`setVar` only for CI-referenced values, and `confirm` before any irreversible action. Keep each `stage` to one focused task (each clears the screen). Use only erasable TypeScript syntax Node 22.18+ can strip (no `enum`, `namespace`, or parameter properties; full import extensions).

### 4. Verify and hand off

- Syntax-check with `node -e "require('node:module').stripTypeScriptTypes(require('node:fs').readFileSync('<script>.mts','utf8'))"`, which needs no packages (`--check` passes a broken `.mts`), or type-check with `tsc --noEmit --strict --erasableSyntaxOnly <script>.mts` (needs `@types/node` for Node globals).
- Note the Node 22.18+ requirement if the repo does not use Node.
- Do not run it end-to-end (it opens browsers and blocks on input). Statically trace that every step-1 value is captured, lands in the right target, and matches CI `secrets.*`/`vars.*` names exactly.
- Tell the user how to run it (`node <script>.mts`), and link it from `README` if committed.
