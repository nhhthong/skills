# Spec index template

Write to `.work/spec-index.md`. Keep it a pointer to the source, never a copy of it.

```markdown
# <Project name>: spec index

Source: `<source file>`, kept unchanged. Indexed on <date>.
Markers: ✅ decided · ⚠️ open · ❌ blocked by an outside party.

## Requirements
| ID | Where in the source | Status |
|---|---|---|
| R1.1 | Phase 1, "Existing auth flow" | ✅ (already built, src/auth/) |
| R1.2 | Phase 1, "Atomic hold with TTL" | ⚠️ O-1 |

## Epics
- <epic-slug>: <requirement codes>. <not cut | cut | done | waits on O-n>. <ticket ids, each with a gist of at most ten words, added as tickets close>

## Metrics
| ID | Metric | Target | Status |
|---|---|---|---|

## Open points
- ⚠️ O-1: <the question>. Owed by <who> since <date>. Needed before <requirement or ticket>.

## Decisions
- <notes ID, e.g. D-3>: <one line>. ADR: <path, only if one exists>.

## Infrastructure
| Component | First needed by | Status |
|---|---|---|

## Out of scope
- <taken from the source, or descoped with D-n>
```

The index is what a new session loads instead of the source: keep it to one line per item. `## Epics` is written by `plan-tickets` and kept current by `implement-ticket` as tickets close; preserve `## Epics` and `## Decisions` when amending an existing index. Omit empty optional sections (`Metrics`, `Decisions`, `Infrastructure`).

An unnumbered constraint list gets the group `R0`: `R0.1`, `R0.2`.

Record every `D-n` decision in `.work/notes.md` first with `By: user | explore-decide | agent, easy to undo`, then link it under `## Decisions`.

An open point holds back only the requirement it names. One the agent can settle becomes a `spike` ticket when `plan-tickets` cuts a ticket that needs it; closing the spike produces a decision, and the open point's line changes to `✅` with the decision's ID. One an outside person owes gets no ticket and no spike: its requirement stays `⚠️` or `❌` until that person answers.
