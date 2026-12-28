# Light Review Playbook

Runs **Standards** and **Spec** only (no Impact or Adversary overhead) for `Tier: light`, `Tier: check`, or low-risk diffs without a ticket.

## 1. Gather Inputs (Lead Only)

Keep lead context lean: **never** read or paste `smells.md` into the lead context. Collect:

- `DiffCmd`, `Snapshot`, `Base`, `FindingsFile`, `PromptsDir`, `WorkerContract` (`[worker.md](../references/worker.md)`), and `Models` from `--review-plan` (or step 1 of [SKILL.md](../SKILL.md)).
- Untracked files (`git ls-files --others --exclude-standard -- ':(top)' ':(exclude).work'`), commit list (`git log <Base>..HEAD --oneline`), repo standards file paths, spec source, `**Contained:**` lines, and binding `D-n` lines.

## 2. Parallel Fan-Out (Standards + Spec)

Spawn both axes together on the `review` model. Each reads [worker.md](../references/worker.md) and its reference file by absolute path:

- **Standards**: [references/standards.md](../references/standards.md) (points to `smells.md`).
- **Spec** (skip only when no ticket is covered and no spec exists; a ticket is its own spec): [references/spec.md](../references/spec.md).

If either returns empty, a placeholder, or wrong format, respawn it **once**. Still broken → write `no report: <what came back>` and halt per **No sub-agents, no review**.

## 3. Escalate If `Contained: yes` Was Wrong

If Spec reports `Contained: wrong, <what it reaches>`:

1. Update the ticket to `**Contained:** no: <what it reaches>` and `**Tier:** full`.
2. Hand off to [full-review.md](full-review.md): spawn Impact and **2** Adversaries (0 ran here), then run the independent Judge over all four axes.

## 4. Independent Judge & Stamps

1. Write raw Standards + Spec reports to `.work/reviews/<ID>-raw.md`.
2. Spawn **ONE fresh Judge subagent** (`review` model) reading [worker.md](../references/worker.md) and [references/judge.md](../references/judge.md) to sort findings per axis and write `.work/reviews/<ID>.md`.
3. Stamp covered tickets with `**Review:** subagents: <axes that ran, in order: Standards, Spec>`, `**Reviewed:** <Snapshot>`, and `Findings:` under `## Result`. State in the summary that Impact and Adversary were skipped because `Tier` is `light`/`check` with `Contained: yes`.
