# Full Review Playbook

Runs Standards, Spec, Impact (when `Contained: no`), and Adversary (1 when `Contained: yes`, 2 when `Contained: no`) in parallel, then hands raw reports to an independent Judge subagent.

## 1. Gather Inputs (Lead Only)

Keep lead context lean: **never** read or paste `smells.md` or full axis guides into the lead context. Gather only paths and commands:

- `DiffCmd`, `Snapshot`, `Base`, `FindingsFile`, `PromptsDir`, `WorkerContract` (`[worker.md](../references/worker.md)`), and `Models` from `--review-plan` (or step 1 of [SKILL.md](../SKILL.md)).
- Untracked files: `git ls-files --others --exclude-standard -- ':(top)' ':(exclude).work'`.
- Commit list: `git log <Base>..HEAD --oneline`.
- **Spec source** (first match): issue refs in commits → user-supplied path → the ticket file (the path on the `Ticket:` line of `--review-plan`) + `.work/spec-index.md` / `.work/spec*.md` / `docs/` or `specs/` matching the branch. If none exists and no ticket is covered, skip the Spec axis and note it. A ticket is its own spec: its axis always runs.
- **Standards file list**: paths of repo coding docs (`CODING_STANDARDS.md`, `CONTRIBUTING.md`, `workflow.md`, linter configs). Pass paths only.
- **Notes**: `D-n` lines binding the ticket (`state.mts --ticket <ID>`).

## 2. Parallel Axis Fan-Out

Spawn all required axes together in parallel. Every subagent MUST read [worker.md](../references/worker.md) and its own reference file by absolute path (`PromptsDir/*.md`):

- **Standards** (`review` model): read [references/standards.md](../references/standards.md) (which points to `smells.md`). Pass `DiffCmd`, untracked list, commit list, and standards file paths.
- **Spec** (`review` model, skip if no spec): read [references/spec.md](../references/spec.md). Pass `DiffCmd`, untracked list, commit list, spec path/content, `**Contained:**` lines, and binding `D-n` lines.
- **Impact** (`review` model, when `Contained: no` or requested; reuse the Impact report in `.work/reviews/<ID>-raw.md` when it is of this same snapshot): read [references/impact.md](../references/impact.md). Pass `DiffCmd`, untracked list, and commit list.
- **Adversary** (1 or 2 subagents on `adversary` models — default `strong` then `fast`): read [references/adversary.md](../references/adversary.md). Pick distinct lenses from the diff (`Failure` / `Security` first when applicable). Pass `DiffCmd`, untracked list, ticket goal + acceptance criteria, and assigned lens.

## 3. Validate Reports & Handle Wrong `Contained: yes`

- **Malformed/empty report**: If an axis returns empty, a placeholder, or ignores its format, respawn it **once** with the same brief. Still broken → write `no report: <what came back>` and halt per **No sub-agents, no review**.
- **Wrong `Contained: yes`**: If Spec reports `Contained: wrong, <what it reaches>`:
  1. Update the ticket to `**Contained:** no: <what it reaches>` and `**Tier:** full`.
  2. Spawn Impact (if not yet run) **and enough Adversary subagents to reach 2 total** (1 more if 1 already ran; 2 if 0 ran because the ticket started as `Tier: light`).

## 4. Persist Raw Reports & Spawn Independent Judge

1. Write all raw axis reports verbatim to `.work/reviews/<ID>-raw.md` (or `.work/reviews/ad-hoc-raw.md` with no ticket).
2. Spawn **ONE fresh Judge subagent** (`review` model, never the authoring context) reading [worker.md](../references/worker.md) and [references/judge.md](../references/judge.md). Give it `.work/reviews/<ID>-raw.md`, the `DiffCmd`, `Snapshot`, and ticket metadata.
3. The Judge reruns every Adversary `repro.sh`, sorts findings per axis (never merging across axes), writes the persistent report to `.work/reviews/<ID>.md` (one file per covered ticket), and returns the summary + exact header stamps.

## 5. Stamp Tickets & Guardrails

For every ticket covered by the diff:

- Set `**Review:** subagents: <axes that ran, in order: Standards, Spec, Impact, Adversary>` (preserve `waived:` and `by user:` unless the user asked for this review).
- Set `**Reviewed:** <Snapshot>`.
- Under `## Result`, write `Findings: <n> act on, <n> fixed, <n> kept (<lenses>)` and each `- Kept: <finding>: <reason>` line from `.work/reviews/<ID>.md`.
- If the Judge flagged `Safe because: ... unproven`, `Door: one-way`, or any critical security/correctness finding left `Kept:`, surface the escalation and pause for user confirmation before merge.

**Rebase verdict carryover (`git patch-id`).** If a reviewed branch is rebased with no code changes, compare the two diffs with whitespace counted, since indentation is code in Python and YAML, and with the work dir left out, since snapshots never hold it:

```bash
git diff <old-Base> <old-Snapshot> -- ':(top)' ':(exclude).work' | git patch-id --verbatim
git diff <new-Base> <new-Snapshot> -- ':(top)' ':(exclude).work' | git patch-id --verbatim
```

Never use `--stable` here: it ignores whitespace. A git without `--verbatim` (before 2.39) means a recheck. Only on an exact match may `**Reviewed:**` update to `<new-Snapshot>` without rerunning axes (append `Rebase carryover: patch-id <id>, snapshot <new-Snapshot>` to `.work/reviews/<ID>.md`). Any mismatch requires a recheck or full review.

**Countersign rule.** Neither the lead nor any subagent may downgrade `Tier`, flip `Contained: no` to `yes`, drop a required axis, or relax a gate on its own. Loosening any gate requires explicit user countersignature in chat, recorded verbatim with `By: user`.
