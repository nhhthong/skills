# Fix Recheck Playbook

Use after a review when the **only** changes since `**Reviewed:**` are fixes for prior findings. If the diff touches a new route, stored data, shared record, or adds work outside the findings, run [full-review.md](full-review.md) instead.

## 1. Snapshot & Delta Diff

1. Take a new snapshot: `node <skills>/session-progress/scripts/state.mts --snapshot <ID>` (no ticket: leave the id out).
2. Compute the delta diff: `git diff <old-Reviewed> <new-Snapshot> -- ':(top)' ':(exclude).work'` plus any newly untracked files.
3. Read `.work/reviews/<ID>.md` to load the prior findings, every Adversary repro command that proved them, and the current `Recheck round` count.

## 2. Enforce Round Cap = 2

Check `Recheck round` in `.work/reviews/<ID>.md`:

- Round 0 → this is **round 1/2**.
- Round 1 → this is **round 2/2**.
- Already at 2/2 with unresolved `Act on` findings → **stop and escalate to the user**. Do not loop further.

## 3. Spawn Independent Recheck Subagent

Spawn **one fresh subagent** on the `review` model (if it cannot start, halt per **No sub-agents, no review**). Give it [worker.md](../references/worker.md), [references/judge.md](../references/judge.md), the delta diff, and `.work/reviews/<ID>.md`, with this brief:

> 1. For each prior finding the diff claims to fix, verify the fix actually resolves the root cause without introducing a new defect.
> 2. **Rerun every relevant Adversary `repro.sh`** named in `.work/reviews/<ID>.md` with the new snapshot id (use the same repeat count for Timing lenses). Never accept a fix on a glance alone; record the exact command, exit status, and decisive output.
> 3. Report any remaining or newly introduced `Act on` findings using the Judge format.

## 4. Update Persistent Review & Stamps

- Append the recheck round (`Recheck round: <1|2>/2, snapshot <new-Snapshot>`), rerun outputs, and updated `Findings:` counts to `.work/reviews/<ID>.md`.
- If a new or remaining `Act on` finding exists:
  - After round 1 → fix it and run round 2.
  - After round 2 → stop and escalate to the user.
- When clean (no unaddressed `Act on` findings), update `**Reviewed:** <new-Snapshot>` on every covered ticket (keep `**Review:**` unchanged) and update `Findings:` under `## Result`.
