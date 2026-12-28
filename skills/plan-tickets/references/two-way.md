# Two-way planning

Two isolated subagents cut the same epic from opposite ends, and you compare. Without subagents — or if `Subagents: ask first` in `workflow.md` is declined — fall back to a single draft in [../playbooks/slice-epic.md](../playbooks/slice-epic.md).

- **Forward** (from current code to goal) orders work well and reuses what exists, but finds missing prerequisites late.
- **Backward** (from done-proof back to code) exposes prerequisites early, but tends to rebuild what already exists.

Where they disagree is where the plan is weakest. Work in `.work/plans/<epic-slug>/`: `brief.md`, `forward.md`, `backward.md`, `compare.md`.

## 1. Ground once

If `Subagents: ask first` is set in `workflow.md`, ask the user once and wait before spawning workers.

Write `brief.md`, the only input both subagents receive:
- Epic goal in two lines, plus its requirement codes with their spec-index lines, statuses, and **relevant source excerpts** (exact wording, not just index labels).
- Binding decisions and notes (`grep -i` of epic/module names in `.work/notes.md`), relevant **ADRs**, and **glossary** terms.
- `.work/plans/<epic-slug>/challenge.md` findings if a prior challenge already ran.
- Code map from step 1: modules, entry points, test commands, and what already exists for this epic.
- Constraints: vertical-slice rules from [slice-epic.md](../playbooks/slice-epic.md), PR size cap, and spec-index `Infrastructure` table.

Put **no ticket ideas** in `brief.md` (a draft anchors both subagents).

Write the **rubric** at the top of `compare.md` before spawning (subagents never see it):
- **Coverage:** every requirement has a ticket whose `Proof` proves it done.
- **Grounding:** fewest assumptions without a source in `brief.md`.
- **Risk first:** riskiest unknown sits in the earliest tickets.
- **Slices:** each ticket is verifiable alone, fits one session, and stays under the PR size cap.
- **Reuse:** builds on existing code instead of rebuilding it.

Add any epic-specific criterion (ordering, backfill, migration window).

## 2. Fan out

Spawn both subagents in one turn, in the background, each opening with [worker.md](../../review-code/references/worker.md) and receiving only `brief.md` plus its own output file (`forward.md` or `backward.md`). Neither sees the other's output.

- **Forward:** "Start from the code as it is. Cut the smallest runnable slice toward the goal, then the next one that builds on it, until every requirement in the brief is met."
- **Backward:** "Start from the end. For each requirement, write the evidence proving it done (command + output, request + response, screen). Ask what must already exist for that proof to pass (data, contract, component, access right, decision) until you reach current code. Group into tickets in build order."

Tell both: "Make the best plan from your direction; do not hedge toward another planner." Both return:

```markdown
## Tickets
- F1 | <title> | <feature|task|bug|spike> | Requirements: <codes> | Blocked by: <ids or none> | Files: <paths> | Proof: <command or observation> | Assumes: <what it assumes true>

## Assumptions
- <every fact assumed true without a source in the brief>

## Considered and rejected
- <cut or order weighed, and why it lost>
```

Number forward tickets `F1…` and backward tickets `B1…`. If one subagent returns nothing, plan from the other and note the dropout.

## 3. Compare

Match tickets by requirement code and proof, not title. Classify each into one row:

| Row | Meaning | Action |
|---|---|---|
| **Both** | Both directions agree | Keep |
| **Backward only** | Prerequisite forward pass would hit late | Add (inside first ticket needing it if infrastructure) |
| **Forward only** | Possible unnecessary scaffolding | Keep only if a requirement or later ticket needs it; else drop with reason |
| **Order conflict** | Disagreement on blocking edge | Keep edge where one ticket truly needs the other's code, data, or decision; drop the other |

Compare `Assumptions`: any unsupported or contradictory assumption becomes an open point in `.work/spec-index.md` sorted by the open-points rule in [slice-epic.md](../playbooks/slice-epic.md).

**Divergence gate (capped at 1 retry):** if fewer than half the tickets land in **Both**, stop — averaging hides an under-specified epic. Name the diverging requirements, run `clarify-grill` on those only, and re-run two-way **at most once**. If overlap is still below 50% after one retry, escalate to the user instead of looping.

## 4. Merge

Score both drafts against the rubric criterion by criterion; take the higher as the base (ties go to fewer tickets). Graft kept tickets from the other draft by hand so it reads as one coherent plan, numbered riskiest unknown first.

Write `compare.md`: rubric scores and base, row counts, every added/dropped/reordered ticket with reason, new open points, and risks with the ticket carrying each. In step 4 of [slice-epic.md](../playbooks/slice-epic.md), include a three-line summary from `compare.md` (added by backward, dropped, reordered).
