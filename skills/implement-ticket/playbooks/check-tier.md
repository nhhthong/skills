# Check-Tier Fast Path (Steps 1–4)

Use this playbook only when `test-plan` sets `**Tier:** check` (no baseline run, no `test-tdd`, no `Able to fail:`, no subagent review).

## Orient & gaps (Steps 1–2)

Confirm the exact files to edit, any binding notes from `state.mts --ticket <ID>`, and the verification command in `## Test plan` (`Proof: <command>` or `No test: <reason>`). If a gap or ambiguity turns out to require branching logic, input validation, or a hard-to-reverse choice, upgrade the tier via `test-plan` and switch to [standard-ticket.md](standard-ticket.md).

## Build (Step 4)

1. **Base:** commit any uncommitted planning files first (under `empowerment`, use `Commit title` with type `chore` and the epic slug; under `micromanagement`, print the commit). Record `**Base:** <git rev-parse --short HEAD>`.
2. **Branch:** under `Delivery: pr`, branch from the default branch using `Branch names` in `workflow.md`. Under `Delivery: commit`, stay on the target branch (respect `Always pause` if it is a protected default branch).
3. **Edit and verify:** make the minimal change and run the `Proof:` command from `## Test plan` (or verify by hand if `No test:` was set). Tick each `- [x]` acceptance criterion once verified in this session.

## Step 4 exit artifacts (write before setting `Step: review`)

- `**Base:** <short SHA>` in the ticket header.
- Every acceptance criterion ticked `- [x]`.
- In `## Result`:
  - `Proof: \`<command>\` -> <deciding output>` (standalone command in backticks that exits non-zero when wrong and is safe to rerun), or `Proof: by hand: <what you did and saw>`.

## Next: Step 5 (`review`)

Set `**Step:** review`, run `state.mts --next <ID>`, and perform the **Tier recheck** in [references/review-self.md](../references/review-self.md). If `check` still holds, write `Tier recheck: check holds: <what the diff touches>` and `**Review:** none`, then proceed to [references/deliver.md](../references/deliver.md). If the diff now branches, calculates, checks input, or touches sensitive/shared areas, upgrade `**Tier:**` and backfill skipped steps from [standard-ticket.md](standard-ticket.md).
