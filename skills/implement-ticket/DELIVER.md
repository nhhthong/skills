# The delivery gate

`implement-ticket` and `implement-spec` both deliver through this. `<skills folder>` is the parent of the folder the skill was loaded from.

## Before delivery

Before any commit, push, pull request or printed delivery command of reviewed work, and before setting `Status` to `in-review` or `done` (except under "Closing" below), run for every ticket being delivered:

```
node <skills folder>/session-progress/state.mts --can-deliver <ID>
```

It must print `yes`: no output is a refusal, whatever the exit code. It checks the `Tier`, `Contained` and `Review` lines of the ticket, and, for a `self` or `subagents:` review, that the code is still what `Reviewed` names. `typed`, `waived` and `none` carry no id, so the code is not compared.

- A missing or wrong `Tier` or `Contained` line, as in a ticket from before 2.4.0, is written as step 2 of `dev:test-plan` says.
- Code changed since the review: "Fixes after a review" in `dev:review-code` (a `self` review: read the change yourself).
- `is on <branch>, not on <branch>` (only with `--branch`): check out the named branch in the checkout that holds `.work/`, then run it again.
- Anything else goes back to the review.

Never edit a header line just to pass. Without Node, compare the `**Tier:**`, `**Contained:**` and `**Review:**` lines with the forms in step 5 of [implement-ticket](SKILL.md), and write no `**Reviewed:**` line.

## Closing

A ticket whose commit already exists is turned from `in-review` to `done` once this prints `yes`:

```
node <skills folder>/session-progress/state.mts --can-close <ID>
```

The code has moved on since that commit, so only the recorded review is checked. Never use it for work not yet committed.
