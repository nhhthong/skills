---
name: review-code
description: "Review changes since a fixed point on separate axes (Standards, Spec, Impact, Adversary) or answer 'what could this break' / blast-radius questions for a risky diff. Runs on request or under empowerment mode."
argument-hint: "A commit, branch, tag, or ticket id"
---

**Who starts this.** The user asks for it (code review or blast-radius check), or `Mode` in `workflow.md` is `empowerment` at the review step. Otherwise tell the user to run `review-code` and stop.

**No sub-agents, no review.** The context that wrote the code carries the assumptions that hid its mistakes, so an inline self-review never counts for `full` (or any requested subagent review). If any sub-agent cannot start (no tool, refused call, or policy block), stop immediately—never retry inline or continue:

1. Set `**Review:** not-run: <quoted reason>` on each covered ticket (keep `Status: in-progress`, `Step: review`).
2. Tell the user the review did not run, quote the reason, and wait.

This stop holds in both modes and is never answered with `ASK:` under `empowerment`. Only the user's own message waives a review (`**Review:** waived: <their words>`) or says they did it themselves (`**Review:** by user: <their words>`).

## 1. Plan & Pin Snapshot

Read repo config (`docs/agents/workflow.md` + `docs/agents/issue-tracker.md`, or `.work/config.md`). If missing, tell the user to run `setup-repo`.

- **With a ticket id:** run `node <skills>/session-progress/scripts/state.mts --review-plan <ID>`. It pins the snapshot ref and prints `Axes`, `Adversaries`, `Base`, `DiffCmd`, `FindingsFile`, `Subagents`, `Models`, `PromptsDir`, and `WorkerContract`.
- **Without a ticket:** set what the playbooks need yourself. `Base` = `git merge-base <fixed-point> HEAD` (no fixed point given: the default branch). `Snapshot` = output of `node <skills>/session-progress/scripts/state.mts --snapshot` (no `.work/`: `HEAD`, once the tree is committed). `DiffCmd` = `git diff <Base> <Snapshot> -- ':(top)' ':(exclude).work'`; stop when it is empty. `PromptsDir` = this skill's `references/`. `FindingsFile` = `.work/reviews/ad-hoc.md`, or one `.work/reviews/<ID>.md` per ticket the diff covers. Classify scope yourself: if the diff touches auth, money, deletes, two writers on one record, an existing route/schema/stored format/message, or adds/changes a public surface, use the **`full`** row (Standards, Spec, Impact, 2 Adversaries); otherwise **`light`** (Standards, Spec).
- **Standalone blast-radius question** ("what could this break"): run the Impact axis directly using [references/impact.md](references/impact.md) (no Standards/Spec/Adversary required unless requested).

## 2. Check Subagent Permission

Check `Subagents:` in `workflow.md` (or `--review-plan` output):

- `allowed` → proceed.
- Missing under `Mode: empowerment` → proceed, as `allowed`. Write nothing: the snapshot is already pinned, and a config edit would enter the reviewed diff.
- `ask first`, or missing under `micromanagement` → ask the user first unless already granted this session. A "no" triggers **No sub-agents, no review**.

## 3. Route to Playbook

| Situation | Playbook |
|---|---|
| Only fixes since `**Reviewed:**` (no new route, stored data, shared record, or extra scope) | [playbooks/fix-recheck.md](playbooks/fix-recheck.md) |
| `Tier: full`, risky no-ticket diff, or Impact/Adversary requested | [playbooks/full-review.md](playbooks/full-review.md) |
| `Tier: light` or `check` (Standards + Spec only) | [playbooks/light-review.md](playbooks/light-review.md) |

## Why Separate Axes

Code can pass one axis and fail another (clean code off spec; on-spec code breaking conventions; clean code breaking an external consumer; safe callers failing on an empty input). Never merge or rerank findings across axes.
