# Sequence

Work in small units, each ending in a verifiable state. Order commits so the history proves the work.

## One unit at a time

In a sweep, migration, or run of similar edits, each unit is a bracket: a known-good state, one change (or batch named in `## Test plan`), the check, then the next unit. Fix or revert any red unit before starting the next. A script or codemod still gets checked after each unit or batch.

## Commit order

Structure commits so each one builds on its own:

- **Bug:** reproducing test (red) first, then fix (green) — if `workflow.md` and CI allow a red-test commit. Otherwise use one commit and record the red-then-green output in `## Result`.
- **Refactor before feature:** subtraction first (dead code removed, one-caller wrappers inlined), then reshape, then feature.
- **Wide change:** expand, migrate in batches, contract (as `plan-tickets` cuts it).
- **Single unit:** one commit.

Adapted from pstack (Lauren Tan, MIT): `principle-sequence-verifiable-units`, `principle-subtract-before-you-add`.
