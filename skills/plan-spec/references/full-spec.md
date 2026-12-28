# Full spec

The branch of [SKILL.md](../SKILL.md) for a conversation or loose documents: propose the testing seams, then fill this template without interviewing the user.

Propose the seams at which the feature will be tested. Prefer existing seams over new ones, at the highest point possible, and as few as possible (ideally one). Do not stop to interview the user about seams: state the proposed seams under `## Testing Decisions`, and record any genuine uncertainty as an open point under `## Open Points`.

```markdown
## Problem Statement

The problem the user is facing, from the user's perspective.

## Solution

The solution to the problem, from the user's perspective.

## User Stories

A numbered list of user stories covering the feature. Size the list to the feature. Each story carries a requirement code `R1.<n>` (or `R<phase>.<n>` when split into phases), matching what `plan-tickets` and `check-tickets.mts --covers` read from a spec index. Format:

R1.1. As an <actor>, I want a <feature>, so that <benefit>

<user-story-example>
R1.1. As a mobile bank customer, I want to see balance on my accounts, so that I can make better informed decisions about my spending
</user-story-example>

Cite these codes in Implementation Decisions and Testing Decisions where they bind one. Mark already-built stories `(already built)` so `plan-tickets` does not re-cut them.

## Implementation Decisions

Decisions already made in the conversation or source:

- Modules to build or modify and their interfaces
- Technical clarifications, architectural decisions, schema changes, API contracts, and key interactions

Avoid specific file paths or code snippets (they go stale fast). Exception: if a prototype produced a snippet encoding a decision more precisely than prose (state machine, reducer, schema, type shape), inline only the decision-rich excerpt and note it came from a prototype. Record any new decision in `.work/notes.md` with `By: user | explore-decide | agent, easy to undo`.

## Testing Decisions

- What makes a good test here (external behaviour, not implementation details)
- Proposed testing seams and modules to test
- Prior art in the codebase, when code exists

## Open Points

One `- ` line per undecided item: the question, the story codes it holds back (`R1.3`), who owes the answer, and since when. A story no open point names counts as decided. Start a settled line with `✅`.

## Out of Scope

Things explicitly excluded or descoped from this spec.

## Further Notes

Any remaining context about the feature.
```
