# Publishing to a real tracker

Use this reference for GitHub, GitLab, Linear, or any CLI-backed tracker. Reading the tracker is always fine. Write commands are **printed for the user under `micromanagement`** and **run by the agent under `Mode: empowerment`** (`Tracker and pull request writes` in `workflow.md`).

## 1. Lint local drafts first

Write ticket drafts in `.work/plans/<epic-slug>/drafts/` using [ticket-template.md](ticket-template.md) with temporary IDs `T-1`, `T-2`… (write an existing tracker blocker as `GH-<n>` / `GL-<n>`; it needs no local file, and `state.mts` reminds you to check that it is closed). Run:

```bash
node <skill folder>/scripts/check-tickets.mts .work/plans/<epic-slug>/drafts --covers <decided requirement codes, comma-separated>
```

Fix every reported line until it exits 0.

## 2. Generate the publish script

Write one script, `.work/handoff/tickets-<epic-slug>.sh`, that:
1. Creates the epic issue if it does not exist yet.
2. Creates one issue per ticket in dependency order (blockers first) using the commands from `docs/agents/issue-tracker.md` and the body sections below.
3. **Always quotes heredocs (`<<'EOF'`)** when passing issue bodies so backticks, `$vars`, and untrusted spec text are never shell-expanded.
4. Captures each created issue number in a variable (e.g. `t1=$(gh issue create ... | sed 's#.*/##')`) so later commands link real issue numbers.
5. Uses native blocking relationships where supported (otherwise populates `## Blocked by`), links each ticket as a sub-issue of the epic, and sets its type per the tracker doc.

## 3. Execute or hand off, then sync local IDs

- Under `micromanagement`: print the script path and contents for the user to run.
- Under `Mode: empowerment`: run the script yourself.
- After the script runs, record each real tracker ID using the repo's prefix — **`GH-<n>`** for GitHub, **`GL-<n>`** for GitLab (pass bare `<n>` to the CLI, always store `GH-<n>` / `GL-<n>` in local files, notes, and commit titles) — into each draft's `**Tracker:**` line, and update `## Epics` in `.work/spec-index.md` to `cut` with the epic's tracker ID.

## Issue body

Each heading below is a `##` section in the tracker issue:

- `## Parent` — reference to the parent epic or source issue.
- `## What to build` — end-to-end behaviour from the user's perspective, not a layer-by-layer list.
- `## Requirements` — requirement codes from the spec index, or `none`.
- `## New infrastructure` — component introduced by this ticket, or `none`.
- `## Files` — paths this ticket expects to edit, create, or delete.
- `## Proof` — command + output, request + response, or screen state proving it done.
- `## Acceptance criteria` — `- [ ]` checklist items.
- `## Blocked by` — blocking issue references, or `None (can start immediately)`. Omit when blockers are set as native edges.
