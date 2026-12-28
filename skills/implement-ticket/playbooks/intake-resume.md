# Step 0: Intake and Resume

Use this playbook when importing a tracker issue, pasting ticket text, starting fresh on a repo, or resuming in-progress/in-review work.

## Pre-flight git hygiene

1. **Dirty working tree check:** run `git status --short`. If there are uncommitted changes outside `.work/` that do not belong to this ticket, name them to the user and stop before touching code.
2. **Branch hygiene under `Delivery: pr`:** if the checkout is currently on another ticket's branch, switch back to the default branch (and sync if needed) before creating the new ticket branch from the `Branch names` template in `workflow.md`, so unrelated commits do not pile onto the new PR. Under `Storage: in-repo` the default branch does not hold the records of tickets whose PR is still open: run `state.mts` again after switching, never start a ticket it lists under `On another branch`, and number new notes above the highest `D-n` / `N-n` on those branches.

## Ticket intake

- **Local ticket id (`T-<n>`, etc.):** read the file named by `state.mts --ticket <ID>`.
- **Tracked-only issue (`GH-<n>` / `GL-<n>`):** fetch it from the tracker and create `.work/tickets/tracked/<ID>-<slug>.md` using `plan-tickets`'s ticket template, including `**Tracker:** <URL>`. Always prefix `GH-` (GitHub) or `GL-` (GitLab) — scripts do not read bare issue numbers.
- **Pasted ticket text:** write `.work/tickets/external/<ID>-<slug>.md` with its existing id, a stated guess for `**Type:**`, `**Requirements:** none`, `**Blocked by:** None`, the acceptance criteria from the text, and `**Files:**` / `**Proof:**` filled during Step 1.

## Resuming (no argument given)

1. Pick the ticket listed under `In progress` in `state.mts` output.
2. If none is in progress, check `In review`: for each whose commit is already merged/committed, close it via [references/deliver.md](../references/deliver.md) (`--can-close`), then pick the next command from a fresh `state.mts` run. If `--can-close` prints `NO` for a `typed` ticket, follow the closing section of [deliver.md](../references/deliver.md); for any other reason, resume at Step 5.
3. If neither list has a ticket, say so and suggest `session-progress`.
4. **Verify before coding:** read the ticket's `Step:` and `## Result`, compare with `git status` and `git diff --stat`, and **run the tests before writing more code** — the ticket file can lag behind the working tree. Continue from the recorded step instead of redoing finished ones, and trust recorded claims only once a fresh run agrees.

## Exit Step 0

Set `**Status:** in-progress` and `**Step:** identify` (replacing any template placeholders). Restate the goal in three lines:
1. Outcome the user wants (not the method).
2. Current problem in the code.
3. Smallest change expected.

If later findings rule out the request as written, stop and say so instead of building around it.
