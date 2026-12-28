# Step 5: Review and Tier Recheck

## 1. Tier recheck (`check` and `light`, waived or not)

The tier was picked before code existed. Read the entire diff since `Base:` (including new files) and re-answer Step 2 of `test-plan` (the three containment questions, the severe question, and the "branches, calculates, or checks input" rule) based on what the diff actually does:

- **Every answer holds:** write `Tier recheck: <tier> holds: <what the diff touches and why>` in `## Result`.
- **Any answer fails** (touches auth, money, deletes, stored data, or shared contracts; or a `check` ticket now branches/validates): upgrade `**Tier:**` and `**Contained:**`, backfill skipped work (baseline at `Base:`, missing tests each seen red on intentionally broken code), and review at the new tier.
- **Looks lighter than planned:** keep the planned tier. Only the user lowers a tier.

## 2. Record `**Review:**`

Write one of these values alone on `**Review:**` in the ticket header (put notes in `## Result`):

- **Resumed ticket:** already `waived: ...`, or `subagents: ...` whose `**Reviewed:**` matches `state.mts --snapshot` now -> keep it and proceed to Step 6. Never replace a waiver. If `subagents:` has an older snapshot id, follow "Fixes after a review" in `review-code`.
- **Tier `check`:** write `**Review:** none`.
- **`micromanagement` (`light` or `full`):** write `**Review:** typed` and print `review-code <ID>` next to the delivery commands.
- **`empowerment`, Tier `light` (self-review):**
  1. Run `node <skills>/session-progress/scripts/state.mts --snapshot <ID>` to pin the snapshot ref and get tree id `<id>`.
  2. Read `git diff <Base> <id> -- . ':(exclude).work'` (which includes new files) against the ticket's criteria and repo standards.
  3. Fix anything breaking a criterion, re-snapshot, and re-read that change; list non-blocking notes in `## Result`. No subagents.
  4. Write `**Review:** self` and `**Reviewed:** <id>`.
- **`empowerment`, Tier `full`:** call `review-code <ID>`. Fix each `Act on` finding, or keep it with `- Kept: <finding>: <reason>` in `## Result` and record `Findings: <n> act on, <n> fixed, <n> kept`. Reading your own diff never replaces `review-code`. Any edit after review (including fixes) must be re-reviewed per `review-code`'s "Fixes after a review".
- **Review did not run (`not-run: <reason>`):** stop here and wait for the user. No commit, no PR, no next ticket.
