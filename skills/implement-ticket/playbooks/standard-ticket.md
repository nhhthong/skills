# Standard Ticket Playbook (Steps 1–4: `light` / `full`)

Use this playbook for `light` and `full` tickets (and bug tickets). Before each step, update `**Step:**` and run `node <skills>/session-progress/scripts/state.mts --next <ID>`.

## Step 1: Orient (`Step: orient`)

- The decisions and notes in `state.mts --ticket <ID>` bind this ticket.
- Locate the module, entry points, neighbor tests, and conventions new code must match. Delegate wide searches to a read-only subagent if available to keep context clean.
- Call `explore-why` only when you must change code whose shape you do not understand.
- Record durable discoveries (where a module lives, unwritten conventions, traps) as `note` lines in `.work/notes.md` tagged with `<ID>` and `structure`, `convention`, or `gotcha`.
- Done when `**Files:**` and the repo's test command are confirmed.

## Step 2: Fill gaps (`Step: fill gaps`)

- **Question a run answers** (library behavior, slow-path timing): run a throwaway script or `explore-prototype` instead of asking.
- **Ambiguous acceptance criterion:** call `clarify-grill` on the missing part only.
- **Choice between options, hard-to-reverse choice** (data store, public API, service boundary, auth, money), **or blocking `spike`:** call `explore-decide`, even if the answer looks obvious.
- **Sign every decision** in `.work/notes.md` with `By: user`, `By: explore-decide`, or `By: agent, easy to undo`.
- **Question only an outside person can answer:** build every independent part, record `OPEN: <question>` in `## Result`, set `**Status:** waiting` (never `blocked` — that status does not exist), and under `micromanagement` suggest `clarify-ask`.

## Step 3: Plan the proof (`Step: plan proof`)

- Call `test-plan`. Done when `**Tier:**`, `**Contained:**`, and `## Test plan` (`Seams:`, `Baseline:`, and table rows) are filled.
- **Tier `full` under `empowerment`:** confirm now that you have a tool to spawn subagents (load it if deferred). Without one, write `**Review:** not-run: <reason>` and stop before building.

## Step 4: Build (`Step: build`)

- **Base & Baseline:** commit any uncommitted planning files first (under `empowerment`: `chore` with epic slug; under `micromanagement`: print commit). Write `**Base:** <git rev-parse --short HEAD>`. Run the plan's `Baseline:` command at `Base:` and write `**Baseline:** green` | `red: <failing checks>` | `none: no code at Base`. List pre-existing red checks in `## Result` and leave them alone unless they hide this ticket's proof — if they hide it, stop and report (under `empowerment`, record `OPEN:` in `## Result` and set `**Status:** waiting`).
- **Branch:** under `Delivery: pr`, create/switch to the ticket branch (from the default branch) per `Branch names` in `workflow.md`. Under `Delivery: commit`, stay on the target branch.
- **Build loop:**
  - **Bug ticket:** call `debug-diagnose` first and let it lead.
  - **`light` / `full`:** call `test-tdd` and build one slice at a time at the plan's seams.
  - **Sweeps, migrations, bugs, or multi-commit work:** follow [references/sequence.md](../references/sequence.md).
- Run single test files often and the full suite once at the end. When a test fails, fix the code. Record external failures (race, leaked key, broken tool) in `.work/notes.md` as `I-n` / `A-n` / `F-n`. Open a `bug` ticket per `workflow.md` for unrelated issues affecting other tickets.
- **Stop when the plan is wrong:** repeated workarounds, needing another ticket's scope, unexpected locks/casts/required fields, or `Proof:` depending on a later ticket -> document in `## Result` and call `plan-tickets` (`split <ID>` or `cancel <ID>`) (or tell the user under `micromanagement`). Adding a test or helper to `Files:` is not a stop.

### Step 4 exit artifacts (REQUIRED before setting `Step: review`)

Write all four before advancing to `Step: review` (otherwise `--next` / `--check` fails):
1. `**Base:** <short SHA>` and `**Baseline:** <status>` in the ticket header.
2. Every acceptance criterion ticked `- [x]` after its proof ran green in this session.
3. `Proof: \`<command>\` -> <deciding output>` in `## Result` (standalone command in backticks, exits non-zero if wrong, safe to rerun).
4. `Able to fail: <how the proof was seen red>` in `## Result`.
