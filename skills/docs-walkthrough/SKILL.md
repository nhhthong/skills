---
name: docs-walkthrough
description: "Write a five-minute walkthrough with diagrams for a finished ticket or epic. Starts on request, or on its own under empowerment mode."
argument-hint: "A ticket id, an epic directory, or nothing for the last finished ticket"
---

# Docs walkthrough

**Who starts this.** The user asks for it, or `Mode` in `workflow.md` is `empowerment` and work has reached this step. Otherwise name the command and stop.

Turn finished work into a **walkthrough note**: one Markdown file a developer new to this code reads in five minutes to learn what was built, why it is shaped that way, and where it lives. Write in plain, present-tense English following `technical-writing` (explanation type). Every claim traces to a source below; if a section has no source, state that in one line rather than guessing.

## Steps

### 1. Pick the target and check storage

- **Ticket id:** that ticket -> output `.work/learn/<ID>-<slug>.md`, heading `# <ID>: <title>`.
- **Epic** (directory under `.work/tickets/`): every ticket in it with `Status: done` or `in-review` -> output `.work/learn/<epic-slug>.md`, heading `# <epic-slug>: <title>` with the covered ticket IDs listed right below.
- **No argument:** the `in-review` or `done` ticket whose file changed most recently.

If a ticket is not `in-review` or `done`, still write the note and prefix it with `Unfinished: <Status>`. If the output file already exists, update it in place. Check `.work/workflow.md`: if `Storage: private`, warn the user at the end that `.work/learn/` is gitignored/local-only and offer to copy the walkthrough to a tracked docs path.

### 2. Gather sources

- **Ticket file:** `What to build`, acceptance criteria, `Requirements`, `New infrastructure`, `## Test plan`, `## Result`, `Base:`.
- **Spec index (`.work/spec-index.md`):** lines for each requirement code, plus open points and decisions naming the ticket.
- **Reviews (`.work/reviews/<ID>.md`):** review findings and adversary/impact checks if present.
- **Notes (`.work/notes.md`):** `grep` for the ticket ID and any decision (`D-n`), issue, or fix (`F-n`) codes referenced.
- **Code diff (bounded):** find the ticket's commit(s) via `git log --grep '<ID>' --format=%H`, then inspect `git show <sha>` or `git diff <Base> <sha> -- . ':(exclude).work'` (never an unbounded `git diff <Base>`). Read changed files for real symbol, route, table, and queue names. If a change sits inside an unfamiliar flow, invoke `explore-how` on that flow.

### 3. Write the walkthrough

Follow the exact section order, tone, and length in [references/example.md](references/example.md). Include `Recorded at: <short-sha> (<YYYY-MM-DD>)` directly under the `#` heading so readers can detect rot.

| Section | Source |
|---|---|
| Summary | `What to build` + `## Result`: what it does and the guarantee it keeps |
| Spec | Requirement codes with `.work/spec-index.md` lines (or `What to build`) |
| Expected outcome | Acceptance criteria, each marked met or not met |
| Case study | Hardest case survived: `concurrency`/`idempotency`/`security`/`resilience` tests, `issue` memos, `.work/reviews/<ID>.md` findings |
| Install | `New infrastructure` and dependencies/migrations added in the diff |
| Implementation | One subsection per part (route, worker, consumer, migration) with file path |
| Decisions and lessons | `decision` (`D-n`) and `fix` (`F-n`) memos, one line each |

Mermaid rules:
- One Mermaid diagram per implementation part (<= 12 nodes) using real code names (`sequenceDiagram` for cross-component calls, `flowchart` for branching, `stateDiagram-v2` for lifecycles).
- In `flowchart`, quote any label containing `(`, `)`, `:`, `{`, `}`, `<`, or `/`. In `sequenceDiagram`, keep participant labels plain.
- No code blocks other than Mermaid; put routes and signatures inline in backticks. Redact all secrets.

### 4. Verify and report

If `mmdc` is on `PATH`, render each Mermaid block to verify it parses; otherwise check every block against the label rules above. Reply with the output path, the Summary line, and any `Storage: private` warning.
