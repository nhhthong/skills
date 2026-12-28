---
name: plan-tickets
description: "Break a plan, spec, or conversation into epics and tracer-bullet tickets, or split, cancel, or reopen an existing ticket."
argument-hint: "[epic-slug | split <ID> | cancel <ID> | reopen <ID>]"
---

**Who starts this.** The user asks for it, or `Mode` in `workflow.md` is `empowerment` and work has reached this step. Otherwise name the command and stop.

Break a plan, spec, or conversation into **tracer-bullet tickets** with explicit blocking edges, or update an existing ticket (`split`, `cancel`, `reopen`).

Read repo config: `docs/agents/issue-tracker.md` and `docs/agents/workflow.md` (via `CLAUDE.md`), or `.work/config.md` when storage is private. If neither exists, tell the user to run `setup-repo`.

**Issue types:** `epic` (parent grouping), `feature` (user-visible vertical slice), `task` (internal/chore work), `bug`, or `spike` (question to settle before coding).

## Route to the right playbook

1. **Source lacks epic/phase structure** -> read [playbooks/cut-epics.md](playbooks/cut-epics.md) first to group requirements into `## Epics` in `.work/spec-index.md`, then continue to step 2 for the next epic only.
2. **Slice one epic into tickets (default)** -> read [playbooks/slice-epic.md](playbooks/slice-epic.md) (covers vertical slicing, wide refactors, two-way planning, open points, and publishing).
3. **Change an existing ticket (`split <ID>`, `cancel <ID>`, `reopen <ID>`)** -> read [playbooks/change-ticket.md](playbooks/change-ticket.md).

## Shared gates

- **High-risk challenge hook:** before publishing a high-risk epic (`> 5` tickets, `>= 1` one-way door, or `Mode: empowerment` on a non-trivial epic), run `plan-challenge` on the breakdown to catch empirically proved contradictions early.
- **Lint gate:** before finishing any slice or ticket change, run `node <skill folder>/scripts/check-tickets.mts` (plus `node <skills folder>/session-progress/scripts/state.mts --check spec` when `.work/spec-index.md` exists) and fix every line until exit 0.
- **`Storage: in-repo` guard:** under `Mode: empowerment`, commit planning files **only when `Storage: in-repo`** in `workflow.md`. Never commit `.work/` when `Storage: private`.
- **Frontier & parent rule:** work any ticket whose blockers are all `done`. Never close or modify a parent issue here.
