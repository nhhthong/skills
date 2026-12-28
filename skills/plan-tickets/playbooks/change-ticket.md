# Change an existing ticket

Use this playbook from [SKILL.md](../SKILL.md) to **split**, **cancel**, or **reopen** an existing ticket (`split <ID>`, `cancel <ID>`, `reopen <ID>`). Nothing is deleted: a cancelled ticket becomes `dropped` so its ID is never reused.

## 1. Read the ground

Read the ticket (under `.work/tickets/` or the tracker issue), every ticket that names it in `Blocked by` (`grep -rnw "<ID>" .work/tickets` — whole-word so `T-1` never matches `T-10`), and every line of `.work/spec-index.md` that names it (open points, infrastructure, epics). Note its `Status`, `Step`, `Base:`, `Review:`, and branch.

Done when you can list the ticket, what blocks it, what it blocks, its requirement codes, and whether work has started.

## 2. Propose

- **split:** divide acceptance criteria into what stays and what moves. The original ID keeps the part that ships first (any work in progress). The moved part gets the next ID ("Next id" rule in the tracker doc), `Blocked by` the original when it needs the original's code, and uses the `<NN>b-` split suffix (e.g. `02b-T-9-<slug>.md`, or `02c-` if `02b-` exists) so `<NN>` never collides. Each part must remain a verifiable vertical slice under the PR size cap; split `Requirements`, `Files`, and `Proof` accordingly.
- **cancel:** state the reason and what happens to its requirement codes (which ticket covers them now, or that nothing does).
- **reopen:** ticket must be `dropped`. Move it back to `ready`, verify every ticket in `Blocked by` still exists and is not `dropped`, and **reset stale `Step:`, `Base:`, `Baseline:`, `Review:`, and `Reviewed:` fields to empty**.

For split and cancel, decide each downstream ticket previously blocked by `<ID>`: it now waits on the original, the new ticket, both, another ticket, or nothing.

Show the change as `before -> after` lines (one per touched ticket, tracker issue, or spec index line), then apply without waiting. Ask only when a ticket splits two ways that fit equally well.

## 3. Apply and verify

- **Local tracker:**
  - *split:* update the original's title and criteria (keep ticked criteria ticked) and add under `## Result`: `Split on <date>: <reason>. Moved to <new ID>.` Write the new ticket using [../references/ticket-template.md](../references/ticket-template.md) with `Status: ready` in the same epic folder using the `<NN>b-` suffix. Rename the original file if its slug no longer matches its title.
  - *cancel:* set `Status: dropped` and add the reason under `## Result`.
  - *reopen:* set `Status: ready`, clear stale `Step:`, `Base:`, `Baseline:`, `Review:`, `Reviewed:`, and add the date and reason under `## Result`.
  - Update all affected `Blocked by` lines and `.work/spec-index.md` lines.
- **Real tracker:** write the matching tracker CLI commands (create sub-issue, edit body, comment, close, or reopen) into `.work/handoff/ticket-change-<ID>.sh` using quoted heredocs (`<<'EOF'`) and `GH-<n>` / `GL-<n>` IDs in local files/notes. Print its path and contents under `micromanagement`, or run it under `Mode: empowerment` (`Tracker and pull request writes` in `workflow.md`).
- **Notes:** append one `D-n` line to `.work/notes.md` with reason, rejected option, tags (original ticket + epic), and **`By: user | explore-decide | agent, easy to undo`**.
- **Verify:** run `node <skill folder>/scripts/check-tickets.mts .work/tickets --epic <epic-slug>` until exit 0, and run `grep -rnw "<ID>" .work/` to confirm no line disagrees with the change.

## 4. Leave code to the user

This playbook changes tickets, not code.
- **Split in progress:** the original keeps its branch and `Base:`. List changed files (`git status --short`) belonging to the moved part and leave them in place for the user.
- **Cancel in progress:** name the branch and worktree, and print `git worktree remove` and `git branch -D`. Call out uncommitted changes plainly; never run cleanup commands without user confirmation.

End with one line naming the next command: `implement-ticket <ID>` or `session-progress`.
