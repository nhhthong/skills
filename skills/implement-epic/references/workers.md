# Workers

How the lead spawns implementer subagents, verifies their output, and cleans up worktrees.

## Spawning

- **Contract:** open every worker brief with [worker.md](../../review-code/references/worker.md).
- **Model:** use the `implement` entry of `Models:` in `workflow.md` (one tier stronger for severe or `full` tickets; note it in the report).
- **One writer per worktree:** create each worktree explicitly from the integration branch: `git worktree add -b <ticket-branch> <path> <integration-branch>`. Never share a worktree or branch. (In sequential fallback without worktrees, spawn one fresh subagent per ticket on the integration branch.)
- **Scope — Steps 0–4 only:** brief the worker with: one-line goal, ticket file path, tier, delivery/commit templates from `workflow.md`, and any exploration notes. Tell it to execute `implement-ticket` Steps 0–4 only, stop once ready for `Step: review`, and **skip Step 3's subagent-tool check** (the lead runs Step 5 review on the integration branch). Workers also skip the `**Step:**` line and `--next` of the state-machine loop, which need write access to `.work/`; the lead's `--check` below replaces them.
- **No `.work/` writes by workers:** workers read `.work/` from the main checkout's absolute path (read-only) and return all ticket header/Result edits and `.work/notes.md` lines in their report. The lead applies them serially.
- **Fresh retries:** send retries or review-fix tasks to a fresh subagent with the full brief + earlier report/branch; never resume an old worker.

## Worker Report Block

Every implementer ends with this exact block:

```text
<ID>: PASS | ISSUES | BLOCKED
Head: <worktree path> <git rev-parse HEAD>, <n> uncommitted files
Proof: `<command>` -> <deciding output>
Able to fail: <how seen red, or "none (check tier)">
Files: <explicit list of changed/added files>
Commit message: <title and body by workflow.md templates>
Ticket updates: <Tier, Contained, Base, Baseline, ticked criteria, ## Result lines>
Issues: <provable problems, or "none">
Notes: <lines to append to .work/notes.md, or "none">
```

A report missing `Head` or `Proof` gets one respawn with the same brief; a second miss is `ISSUES`.

## Lead Verification Before Integration

1. Apply `Ticket updates:` and `Notes:` to `.work/` in the main checkout (lead only) and set `**Step:** review`.
2. Run the ticket's `Proof:` command yourself inside its worktree on the current files and compare output with the report; any mismatch makes it `ISSUES`.
3. Run `node <skills>/session-progress/scripts/state.mts --check <ID>`. Anything missing goes back to a fresh implementer.
4. Stage only explicit `Files:` from `git -C <worktree> status --short` — never `git add -A`.

## Worktree Cleanup

Run `bash <skills>/implement-epic/scripts/worktree-audit.sh <integration-branch>`. Remove only `safe` worktrees (`git worktree remove <path>`, never `--force`). Hold `hold-wip` (changed or new files), `hold-open-pr`, and `review` worktrees and report why, so no uncommitted or unmerged work is lost.
