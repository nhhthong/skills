---
name: implement-epic
description: "Implement an epic, a spec, or all ready tickets across waves via worktrees or subagents. Starts on request, or on its own under empowerment mode."
argument-hint: "epic <slug>, all, or a spec path"
---

**Who starts this.** The user asks for it, or `Mode` in `workflow.md` is `empowerment` and work has reached this step. Otherwise name the command and stop.

Implement an `epic <slug>`, `all` ready tickets, or a spec path across dependency waves on one **integration branch**, using parallel worktrees or sequential fresh subagents.

## Setup & Rules

1. **Load state first:** run `node <skills>/session-progress/scripts/state.mts` (`<skills>` is the parent of this skill's folder). Missing config -> tell the user to run `setup-repo`. Uncommitted changes outside `.work/` -> name them and stop.
2. **Mode & boundaries:** `Mode: empowerment` runs commits/merges/pushes; `Mode: micromanagement` prints scripts and commands. PR and tracker writes follow `Tracker and pull request writes` in `workflow.md`. Always honor `Always pause` (including merging/pushing to a protected default branch) and check `Subagents: allowed | ask first` before spawning any subagent.
3. **Execution fallback:** if subagents are unavailable (or declined under `ask first`), run **one** ready ticket via [implement-ticket](../implement-ticket/SKILL.md) and hand off with `session-progress`. If worktrees are unavailable, run fresh subagents sequentially on the integration branch.
4. **Lead alone writes `.work/`:** workers never edit `.work/tickets/`, `.work/notes.md`, or `.work/spec-index.md` directly (prevents `in-repo` dirty-checkout races). Workers return proposed updates; the lead applies them serially.
5. **Persist orchestrator state:** create/update `.work/plans/epic-run.md` with scope, target branch, integration branch, base SHA, wave number, and `Merged in epic:` (ticket IDs + branches) so interrupted runs resume cleanly. **When that file exists without a `Finished:` line, start with [references/resume.md](references/resume.md), not with Step 1.**

Read [references/workers.md](references/workers.md) before Step 4.

## Steps

1. **Plan the graph:** inspect the spec/epic tickets from `state.mts`. Under `Delivery: pr` with a PR size cap, plan one PR per ticket branch (all still merged into the integration branch for review).
2. **(Optional) Pre-explore:** spawn a read-only exploration subagent to write shared notes to `.work/plans/epic-explore.md` (returned to lead) so implementers focus on coding.
3. **Create integration branch:** in the main checkout (holding `.work/`), run `git switch -c <integration-branch>` from the target branch, record its base SHA in `.work/plans/epic-run.md`, and keep it checked out there.
4. **Run a wave:** select ready tickets in scope whose blockers are `done`, `dropped`, or already listed in `Merged in epic:` (so `in-review` tickets merged in earlier waves do not deadlock Wave 2). Leave out tickets that `state.mts` lists under `On another branch`. Tickets with overlapping `Files:` run sequentially; disjoint tickets run in parallel worktrees (one fresh implementer per ticket, Steps 0–4 only; see [references/workers.md](references/workers.md)).
5. **Verify & merge wave:** for each `PASS`, apply its `Notes:` and `Ticket updates:` to `.work/`, rerun its proof command in its worktree, and pass `state.mts --check <ID>` at `Step: review`. These commits and merges stay on the integration branch and come before the review; the delivery gate of Step 8 guards everything that leaves it.
   - Under `Mode: empowerment`: stage explicit files (never `git add -A`), commit each ticket, `git merge --no-ff <ticket-branch>` into the integration branch, record `<ID>` in `Merged in epic:`, keep `Status: in-review`, and **run integration/full tests on the integration branch** to catch cross-file semantic conflicts before the next wave.
   - Under `Mode: micromanagement`: save explicit-file commit/merge commands to `.work/handoff/integration-<n>.sh`, list its tickets and branches in `epic-run.md` under `Waiting for merge:`, stop, and tell the user to run it and invoke `implement-epic` again. The next run starts at [references/resume.md](references/resume.md).
6. **Repeat Steps 4–5** until the scope is merged. Under `all`, if `state.mts` lists `Decided, no ticket yet` or uncut epics, call `plan-tickets` and continue; stop when remaining work waits on open points owed by outsiders.
7. **Review integration branch:** run `Tier recheck` ([review-self.md](../implement-ticket/references/review-self.md)) for every `check` and `light` ticket. Run `state.mts --snapshot --branch <integration-branch>`.
   - Under `Mode: micromanagement`: set `**Review:** typed` (`none` for `check`), print `review-code <base-SHA>`, and **pause for user review** before Step 8. When the user says they reviewed it themselves, write `**Review:** by user: <their words>`.
   - Under `Mode: empowerment`: call `review-code <base-SHA>` with the ticket files as spec (`not-run` halts immediately; nothing pushed/merged). It must leave one `.work/reviews/<ID>.md` per covered ticket, or Step 8 refuses that ticket. Fix findings via a fresh implementer per affected ticket branch, rerun proof, re-merge, and re-verify via the `fix-recheck` playbook of `review-code`.
8. **Gate & deliver:** pass `state.mts --can-deliver <ID> --branch <integration-branch>` for every ticket ([deliver.md](../implement-ticket/references/deliver.md)). Update `Status:`, `.work/spec-index.md`, and confirmed `F-n` notes, and add `Finished: <date>` to `epic-run.md`. Under `Storage: in-repo`, commit `.work/` updates on the integration branch **before** pushing or merging.
   - `Delivery: commit`: merge the integration branch back into the target branch (respecting `Always pause`; print commands under `micromanagement`).
   - `Delivery: pr`: push `<integration-branch>` and open/print the PR with `review-pr` per `workflow.md`. With a PR size cap, open one PR per ticket branch as [references/ticket-prs.md](references/ticket-prs.md) says, so each PR carries its ticket record.
9. **Audit & remove worktrees:** run `bash <skills>/implement-epic/scripts/worktree-audit.sh <integration-branch>` and remove only `safe` worktrees, with plain `git worktree remove` and never `--force`.
