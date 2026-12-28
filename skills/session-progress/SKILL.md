---
name: session-progress
description: "Report where epics and tickets stand, write a session handoff, or recall context after a gap. Use when asked for status, 'hand off', or 'where were we'."
argument-hint: "Epic, ticket id, 'handoff', 'recall', or blank"
---

# Session Progress

Give the user a **progress report** (read-only), write a **handoff**, or **recall** context across sessions. Status changes belong to `implement-ticket`; closing open points belongs to `explore-decide`.

## Routing

- Argument is `handoff` (or the user asks to hand off / compact the session): follow [playbooks/handoff.md](playbooks/handoff.md).
- Argument is `recall` (or the user asks to reconstruct / catch up after a gap or crash): follow [playbooks/recall.md](playbooks/recall.md).
- Otherwise, treat the argument as an epic, a ticket id, or blank (overview) and run the progress steps below.

## Steps

1. **Load state with one command.** Run `node <skills folder>/session-progress/scripts/state.mts` (`<skills folder>` is the parent of this skill's directory). Add `--ticket <ID>` for a ticket target, or `--check <ID>` to list what finished steps missed. Do not re-read files the script already summarises.
   - With a real tracker, add its open issues (`gh issue list` or `glab issue list`) for tickets with no local file yet.
   - Without Node: `grep -rEH '^\*\*(Type|Parent|Blocked by|Status|Step):\*\*' .work/tickets`, `Epics` and `Open points` in `.work/spec-index.md`, `git status --short`, `git log -1 --format='%h %s'`, and the tail of `.work/notes.md`.
   - If `.work/` is missing, say the repo has no recorded work and stop.

2. **Pick depth from target.** Blank: overview (~30 lines). Epic: its tickets with status and blockers. Ticket id: acceptance criteria (met/unmet), test plan, decisions, and notes.

3. **Add what the script cannot see** (only when target or `Looks wrong` calls for it):
   - recurring issues, approaches that failed twice (`grep -w 'I-<n>' .work/notes.md`), or reverts (`git log --oneline --grep='[Rr]evert' -n 10`);
   - an `in-progress` ticket with no commit or note in 3+ days;
   - an `in-review` ticket on a clean tree with commits (possibly delivered but never closed);
   - an open point owed by a person (surface under `Waiting on you` with what it blocks).
   Report mismatches without editing files.

4. **Choose next step.** Use the script's `Next:` line unless step 3 found something that must come first.

5. **Write the report.** Every status is quoted from a ticket file or tracker; name missing facts as missing. Counts come from the script's `Tickets:` line.

## Report format

```markdown
**Where we are:** <epic in progress, tickets done/total, current ticket and step>

**Breakdown**
| Epic | Status | Tickets |
|---|---|---|
| <title> | <status> | <done>/<total>, or "not cut yet" |

**Epic in progress: <title>**
| Ticket | Status | Title | Waits on |
|---|---|---|---|

**Current ticket: <ID> <title>**
- Step: <Step>. Next action: <Result or last note>
- Branch: <name>. Uncommitted: <n>. Last commit: <hash subject>

**Open points**
- <id>: <question>. Owed by <who> since <date>. Blocks <ticket or requirement>.

**Waiting on you** (highest risk first; each item decision-complete)
- [<risk: high|med|low>] <decision needed> — Options: <A vs B>. Pick: <recommendation>. Impact: <what changes>.

**Problems** (at most 5, worst first)
- <reverted fix, recurring issue, or twice-failed approach>. Source: <note ID or commit>

**Looks wrong**
- <mismatch, and which two sources disagree>

**Next:** <command from step 4>
```

Each ticket carries one state: `ready`, `blocked by <id>`, `waiting`, `in-progress <branch>`, `verified, uncommitted`, `in-review`, `done <commit>`, `reverted <commit>`, or `dropped`. Omit empty sections.
