# The delivery gate

`implement-ticket` and `implement-spec` both deliver through this. `<skills folder>` is the parent of the folder the skill was loaded from.

## Before delivery

Before any commit, push, pull request or printed delivery command of reviewed work, and before setting `Status` to `in-review` or `done` (except under "Closing" below), run for every ticket being delivered:

```
node <skills folder>/session-progress/state.mts --can-deliver <ID>
```

It must print `yes`: no output is a refusal, whatever the exit code. It checks the `Tier`, `Contained` and `Review` lines of the ticket, and, for a `self` or `subagents:` review, that the code is still what `Reviewed` names. `typed`, `waived` and `none` carry no id, so the code is not compared. Then it checks what every step had to leave in the ticket, and names the step on each line it prints:

| Step | What it needs |
|---|---|
| identify | no text left from the template |
| fill gaps | every `D-n` line tagged with the ticket or its epic says who decided |
| plan proof | `Tier`, `Contained`, and a filled `## Test plan` |
| build | `Base`, `Baseline`, every criterion ticked, a `Proof:` and an `Able to fail:` line |
| review | at tier `check` or `light`, `Tier recheck: <tier> holds: ...`; after subagents, `Findings:` where act on equals fixed plus kept, with a `- Kept:` line for each one kept |
| deliver | `Verdict: VERIFIED` and an `Applied:` line |

Last, it reruns the command on the `Proof:` line of `## Result` from the repo root, for up to 9 minutes, and refuses when it fails: give the call a timeout of 10 minutes when the suite is slow. A `Proof: by hand: ...` is not rerun.

Tier `check` needs no `Baseline`, `Able to fail` or test table; a spike needs none of it.

- A missing or wrong `Tier` or `Contained` line, as in a ticket from before 2.4.0, is written as step 2 of `dev:test-plan` says.
- Code changed since the review: "Fixes after a review" in `dev:review-code` (a `self` review: read the change yourself).
- `is on <branch>, not on <branch>` (only with `--branch`): check out the named branch in the checkout that holds `.work/`, then run it again.
- A line that names a step: do that step's work, as [implement-ticket](SKILL.md) says. A ticket worked before this check existed usually did the work and only lacks the line: write it from the diff, the tests and the notes, and rerun the proof when no output was kept.
- `the proof, rerun now, failed`: the work or the claim is wrong. Find out which, fix it, and correct `## Result`. A changed test counts as changed code.
- `cannot be rerun`: put the command alone in backticks at the start of the `Proof:` line.
- Anything else goes back to the review.

Never edit a line just to pass. Without Node, compare the `**Tier:**`, `**Contained:**` and `**Review:**` lines with the forms in step 5 of [implement-ticket](SKILL.md), and write no `**Reviewed:**` line.

## Closing

A ticket whose commit already exists is turned from `in-review` to `done` once this prints `yes`:

```
node <skills folder>/session-progress/state.mts --can-close <ID>
```

The code has moved on since that commit, so only the recorded review is checked. Never use it for work not yet committed.
