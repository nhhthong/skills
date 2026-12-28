# Ticket template

The file template for one ticket. `plan-tickets` writes it (both when slicing and when splitting), and `implement-ticket` writes it for tracked or pasted tickets. [check-tickets.mts](../scripts/check-tickets.mts) lints it.

```markdown
# T-1: Short descriptive title

**Type:** feature
**Parent:** epic-slug
**Tracker:**
**Requirements:** R1.1, R1.2
**Blocked by:** None (can start immediately)
**Status:** ready
**New infrastructure:** none
**Files:** src/feature/handler.ts, src/feature/handler.test.ts
**Proof:** npm test -- handler.test.ts exits 0
**Step:**
**Base:**
**Baseline:**
**Tier:**
**Contained:**
**Review:**
**Reviewed:**

**What to build:** End-to-end behaviour this ticket makes work, from the user's perspective.

- [ ] Concrete observable outcome 1
- [ ] Concrete observable outcome 2

## Test plan

## Result
```

Field notes:
- Replace every example value above before running `check-tickets.mts` (never leave angle-bracket placeholders in header lines — the linter rejects placeholder tokens).
- `**Tracker:**` is optional: leave blank (or omit) for local-only tickets; fill with `GH-<n>` or `GL-<n>` once published to a real tracker.
- `**Type:**` takes `feature`, `task`, `bug`, or `spike`.
- `**Status:**` takes `ready`, `in-progress`, `in-review`, `waiting` (a spike whose answer an outside person owes), `done`, or `dropped`.
- `**Proof:**` names a command that exists when this ticket is worked or that this ticket creates.
- Leave `**Step:**`, `**Base:**`, `**Baseline:**`, `**Tier:**`, `**Contained:**`, `**Review:**`, and `**Reviewed:**` empty at creation time (`implement-ticket`, `test-plan`, and `review-code` populate them).

Outside `**Files:**`, avoid specific file paths or code snippets that go stale fast. Exception: if a prototype produced a snippet encoding a decision more precisely than prose (state machine, reducer, schema, type shape), inline only the decision-rich excerpt and note it came from a prototype.
