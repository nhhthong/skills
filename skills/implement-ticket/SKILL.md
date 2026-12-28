---
name: implement-ticket
description: "Take one ticket from start to delivery: orient, fill gaps, plan proof, build, review, deliver, and close. Also resumes unfinished work. Starts on request, or on its own under empowerment mode."
argument-hint: "A ticket id, pasted ticket text, or nothing to resume work in progress"
---

**Who starts this.** The user asks for it, or `Mode` in `workflow.md` is `empowerment` and work has reached this step. Otherwise name the command and stop.

Take **one ticket** to delivery. For multi-ticket `epic <slug>`, `all`, or a full spec, use `implement-epic`.

Config lives in `docs/agents/workflow.md` and `docs/agents/issue-tracker.md` (or `.work/config.md` under `Storage: private`). If neither exists, tell the user to run `setup-repo`.

## State-machine loop

Load state before reading other files (`<skills>` is the parent of this skill's folder):

```bash
node <skills>/session-progress/scripts/state.mts                # overview: config, git, tickets, next
node <skills>/session-progress/scripts/state.mts --ticket <ID>  # ticket brief, requirements, binding notes
```

Every worked ticket has a local file under `.work/tickets/`. Before every step, update `**Step:**` (`identify`, `orient`, `fill gaps`, `plan proof`, `build`, `review`, `deliver`, `close`) and run:

```bash
node <skills>/session-progress/scripts/state.mts --next <ID>
```

`--next` verifies finished steps and prints active config, the playbook to read, and exact exit artifacts. On `NOT READY`, finish the missing work before advancing. Never write a line just to satisfy the check. Without Node, read `workflow.md`, the ticket file, `.work/spec-index.md`, and `grep -i` `.work/notes.md`.

Under `Mode: empowerment`, take the recommended answer where a step asks and record `ASK: <question> -> <answer>` in `## Result`. **Always pause** still stops you — including direct commit/push to a protected default branch under `Delivery: commit`, a review that did not run (`not-run`), and starting subagents under `Subagents: ask first`.

## Rigor by tier

| Tier | Baseline at `Base:` | Build | Review (step 5) |
|---|---|---|---|
| `check` | none | edit + run command ([check-tier](playbooks/check-tier.md)) | tier recheck only (`none`) |
| `light` | touched area's tests | `test-tdd` ([standard-ticket](playbooks/standard-ticket.md)) | tier recheck + self ([review-self](references/review-self.md)) |
| `full` | whole suite | `test-tdd` ([standard-ticket](playbooks/standard-ticket.md)) | `review-code` subagents |
| `spike` | none | throwaway proof / `explore-decide` | none (answer + signed decision) |

## Routing

Follow `--next <ID>` and open only the file needed for the current step:

- **Step 0 — Identify, import, or resume** (tracked `GH-`/`GL-`, pasted text, resume, dirty-tree and branch hygiene): [playbooks/intake-resume.md](playbooks/intake-resume.md)
- **Steps 1–4 — `check` tier fast path**: [playbooks/check-tier.md](playbooks/check-tier.md)
- **Steps 1–4 — `light` / `full` tier & bug tickets** (orient, fill gaps, `test-plan`, `test-tdd` / `debug-diagnose`, build exit artifacts): [playbooks/standard-ticket.md](playbooks/standard-ticket.md)
- **Step 5 — Review** (tier recheck, `light` self-review, `micromanagement` `typed`, `full` delegation): [references/review-self.md](references/review-self.md)
- **Steps 6–7 — Deliver and close** (`--can-deliver`, `--can-close`, commit/PR, `spec-index.md`, tracker mirror): [references/deliver.md](references/deliver.md)
- **Sweeps, migrations, bugs, or multi-commit work**: [references/sequence.md](references/sequence.md)

Record each playbook/reference read and skill called on `Applied:` in `## Result` (and `skip: <step>: <reason>` for skipped steps). End with one line naming the next command: `implement-ticket <ID>` for the next ready ticket, or `session-progress`.
