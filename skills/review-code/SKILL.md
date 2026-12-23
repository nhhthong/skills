---
name: review-code
description: "Review changes since a fixed point on separate axes: Standards, Spec and, for risky changes, Impact and Adversary (attempts to break it, kept only when a run proves them). On request, or under empowerment mode."
argument-hint: "A commit, branch or tag to compare against, or a ticket id"
---

**Who starts this.** The user asks for it (types it or names it), or `Mode` in `workflow.md` is `empowerment` and the work has reached this step. In any other case, tell the user which command to type, and stop.

Review of the changes since a fixed point the user supplies, uncommitted work included, on separate axes:

- **Standards**: does the code conform to this repo's documented coding standards?
- **Spec**: does the code faithfully implement the originating issue / spec?
- **Impact** (risky changes only): what does the change break outside the diff, and is the fact it is safe because of proven?
- **Adversary** (risky changes only): what input or timing breaks the change? Only findings a command proves are kept.

Each axis runs as a **parallel sub-agent** (Adversary as 1 or 2 of them) so they don't pollute each other's context, then this skill judges and aggregates their findings.

**No sub-agents, no review.** The context that wrote the code carries the assumptions that hid its mistakes, so an axis you run yourself does not count. When any sub-agent cannot be started, for whatever reason (no Agent tool, a refused call, an instruction against spawning), stop at once: do not retry, do not review inline, do not go on to other work. Then:

1. Set the header line `**Review:** not-run: <the error or instruction, quoted>` in each ticket the review covers. A ticket not yet delivered stays at `Status: in-progress`, `Step: review`.
2. Tell the user the review did not run, quote the reason, and wait. They choose: remove the cause and run `/dev:review-code <ID>` again, or waive the review.

This stop holds in both modes. Under `empowerment` it is never answered with an `ASK:` line. Only the user's own message waives a review; record it as `**Review:** waived: <their words>`.

Read this repo's configuration: `docs/agents/issue-tracker.md` and `docs/agents/workflow.md` (reached from `CLAUDE.md`), or `.work/config.md` when storage is private. If neither exists, tell the user to run `/dev:setup-repo`.

## Process

### 1. Pin the fixed point

Whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.). A ticket id (`EC-7`) is accepted too: find its file under `.work/tickets/` and use its `**Base:**` line; that ticket file is then also the spec for step 2. If they didn't specify one, or the ticket has no `Base:` line, ask for it (under `Mode: empowerment`, use the `Base:` of the ticket most recently set to `in-review`, else the merge-base with the default branch, and write an `ASK:` line).

Capture the diff command once. The review usually runs before the commit, so it compares the **working tree**, not just commits:

- `BASE=$(git merge-base <fixed-point> HEAD)`
- Diff: `git diff $BASE -- . ':(exclude).work'` (commits since the merge-base plus uncommitted changes to tracked files; the tracker directory is left out).
- New files: `git ls-files --others --exclude-standard -- . ':(exclude).work'`. They are not in the diff; the sub-agents read them in full.
- Commits: `git log <fixed-point>..HEAD --oneline` (may be empty when nothing is committed yet).

Before going further, confirm the fixed point resolves (`git rev-parse <fixed-point>`) and that the diff or the new-file list is non-empty. A bad ref or nothing to review should fail here, not inside parallel sub-agents.

### 2. Identify the spec source

Look for the originating spec, in this order:

1. Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.), fetched via the workflow in the tracker doc.
2. A path the user passed as an argument.
3. The ticket file under `.work/tickets/` that matches the branch name (its `Requirements` line points into `.work/spec-index.md`), or a full spec at `.work/spec.md` / `.work/spec-*.md` (local tracker), or a spec file under `docs/` or `specs/` matching the branch name or feature.
4. If nothing is found, the **Spec** sub-agent skips and reports "no spec found"; the user can run the review again with the spec's path.

### 3. Identify the standards sources

Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list, and so must the delivery rules in `workflow.md` (branch names, commit convention, PR size cap, PR template, reviewers).

On top of whatever the repo documents, the Standards axis always carries the **smell baseline** ([SMELLS.md](SMELLS.md)): a fixed set of Fowler code smells (_Refactoring_, ch.3) plus a few failure shapes agents often produce. It applies even when a repo documents nothing. Two rules bind it:

- **The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Like any standard here, skip anything tooling already enforces.

Read [SMELLS.md](SMELLS.md) now: step 5 pastes it into the Standards prompt.

### 4. Decide which axes run

This is the one rule for which axes run; other skills point here. Standards and Spec always run. Read `**Tier:**` and `**Contained:**` from the header of the ticket, or of every ticket the diff covers, and take the widest row that fits:

| The diff | Axes | Adversaries |
|---|---|---|
| Tier `full` with `Contained: no`, which every severe ticket is (money, auth, deletes, two writers on one record) | Standards, Spec, Impact, Adversary | 2 |
| Tier `full` with `Contained: yes` | Standards, Spec, Adversary | 1 |
| Tier `check` or `light` | Standards, Spec | 0 |

A ticket without these lines gets them first, as step 2 of `dev:test-plan` says. With no ticket, answer `contained` yourself the same way: `no` takes the first row, `yes` the last. A diff that changes data something already reads is `no`: the request or response of an existing route, a schema or stored format with rows in it, a message a consumer parses, a public type with callers. A new route, table or type that nothing uses yet is `yes`.

An axis the user asks for always runs. Reuse the reply when the ticket's `Applied:` line already lists `dev:review-impact` for this diff. Say in the summary which axes were left out and why.

### 5. Spawn the sub-agents in parallel

The `Subagents` line in `workflow.md` says whether the user has asked for these sub-agents:

- `allowed`: they have. Go on.
- No such line, `Mode: empowerment`: choosing that mode covers it. Add the line with `allowed`, and go on.
- `ask first`, or no such line under `micromanagement`: ask now and wait for the user's own answer, unless they already asked for sub-agents in this session. A no is a sub-agent that cannot be started.

**Snapshot first.** Just before the first call, run `node <skills folder>/session-progress/state.mts --snapshot` (`<skills folder>` is the parent of the folder this file was loaded from) and keep the id: it is the code this review reads.

Issue the sub-agent calls together, in the foreground, and collect the reports they return. Spawn the Standards, Spec and Impact sub-agents on the `review` entry of the `Models:` line in `workflow.md`. The Standards and Spec prompts include the finding format from [JUDGMENT.md](JUDGMENT.md), pasted in full; the Impact sub-agent keeps the Reply format of `review-impact`.

**Standards sub-agent prompt** should include:

- The full diff command, the new-file list and the commit list.
- The list of standards-source files you found in step 3, **plus [SMELLS.md](SMELLS.md)** pasted in full (the sub-agent has no other access to it).
- The brief: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Under 400 words."

**Spec sub-agent prompt** should include:

- The diff command, the new-file list and the commit list.
- The path or fetched contents of the spec, and each covered ticket's `**Contained:**` line.
- The `D-n` lines of `.work/notes.md` that bind the ticket (`state.mts --ticket <ID>` lists them).
- The brief: "Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Then check each `Contained: yes`: open the callers it names and repeat its search; report `Contained: holds` or `Contained: wrong, <the caller, stored data or shared record it missed>`. A `D-n` line without `By: user` is the implementer's own choice, not a requirement: check that it fits the spec, and report one that contradicts it or that is hard to reverse yet marked `By: agent`. Under 400 words."

**Impact sub-agent prompt** (when step 4 says so) should include:

- The diff command, the new-file list and the commit list.
- The brief: "Call the Skill tool with `dev:review-impact` on this diff and return its reply."

**Adversary sub-agents** (when step 4 says so): read [ADVERSARY.md](ADVERSARY.md) and spawn them as it says, with the same diff command, new-file list and commit list.

If the spec is missing, skip the Spec sub-agent and note this in the final report.

### 6. Judge and aggregate

Sort each axis's findings as [JUDGMENT.md](JUDGMENT.md) says: Act on, Consider, Noted, Dismissed. Check a finding against the code before you dismiss it; a dismissal carries its reason.

An axis that returns nothing, a placeholder, or a reply that does not match its expected format is not a clean report: spawn it again, once, with the same brief. Still broken the second time, write that axis's heading with one line, `no report: <what came back>`, then stop as **No sub-agents, no review** says: a review with a missing axis did not run.

**A wrong `Contained: yes`** changes what must run: set the ticket's line to `no: <what it reaches>`, and its tier to `full`, then spawn Impact and the second Adversary before you go on.

Judge the Adversary findings as [ADVERSARY.md](ADVERSARY.md) says first: rerun each command, and drop what does not reproduce.

Present each axis under its own heading (`## Standards`, `## Spec`, `## Impact`, `## Adversary`), with its findings in those four groups. Under `## Impact`, keep the `Safe because` and `Door` lines of the reply as they are, and sort only its Risks; `review-pr` copies those two lines. Do **not** merge or rerank findings across axes, because the axes are deliberately separate (see _Why separate axes_).

End with a one-line summary: Act-on findings per axis, the worst issue _within each axis_ (if any), and whether Impact and Adversary ran or were skipped. Don't pick a single winner across axes: that's the reranking the separation exists to prevent.

The review covers the ticket you were given, or, for a commit or branch, every ticket whose work is in the diff (the ids in the commit list). Replace the `**Review:**` line in the header of each with the axes that ran, in this order, and nothing else on the line. Leave a `waived:` line as it is, unless the user asked for this review.

```
**Review:** subagents: Standards, Spec, Impact, Adversary
**Reviewed:** <the id from step 5>
```

An axis counts when its sub-agent reported; a reused `review-impact` reply counts as Impact. With no spec, Spec has nothing to report and no ticket to record on. Under `## Result` add `Findings: <n> act on, <n> fixed, <n> kept`, with the lenses used, and one `- Kept: <finding>: <reason>` line for each one kept. The gate reads both.

## Fixes after a review

`Reviewed:` names the code the sub-agents read. The gate refuses once the code differs, so a fix made after the reports is not delivered unread. When the only change since is fixes:

1. Take a new snapshot.
2. Spawn one sub-agent on the `review` model with `git diff <Reviewed> <new id>`, the findings it is meant to fix, and: "Does each fix do what its finding asks? What does this change break?"
3. Judge the reply as step 6 does. A new Act on finding is fixed and goes round again; a second round that still has one goes to the user.
4. Write the new id on `**Reviewed:**` of every ticket the review covered. The `Review:` line stays.

A change that reaches something new (a route, stored data, a shared record), or work beyond the findings, gets the whole review again. A sub-agent that cannot start is **No sub-agents, no review**.

## Why separate axes

A change can pass one axis and fail another:

- Code that follows every standard but implements the wrong thing → **Standards pass, Spec fail.**
- Code that does exactly what the issue asked but breaks the project's conventions → **Spec pass, Standards fail.**
- Code that is clean and on spec but changes a response another service parses → **Standards and Spec pass, Impact fail.**
- Code that is safe for every caller but returns the wrong total for an empty cart → **Impact pass, Adversary fail.**

Reporting them separately stops one axis from masking another.
