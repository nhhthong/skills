# Cut epics

Use this playbook from [SKILL.md](../SKILL.md) before slicing tickets when the source has no epic or phase structure yet.

## 1. Gather context

Work from whatever is already in the conversation context. If the user passed a reference (a spec path, issue number, or URL), fetch and read its full body and comments. Read `.work/spec-index.md` if it exists, else `.work/spec.md` (a full spec's `R<n>.<n>` codes work the same way for `Requirements:` and `--covers`).

Skip requirements already marked `(already built)` or `(descoped)` in the spec.

## 2. Cut epics only when the source lacks them

- **Source already divides work into phases with completion criteria** (a roadmap): each phase is an epic. Write nothing for the epics, note that you skipped epic cutting, and move straight to [slice-epic.md](slice-epic.md) for the phase being worked next.
- **No such structure:** group requirements by **area of the business**, not by directory or layer.
  - Size follows the source: up to ~12 requirements is **one epic**; beyond that, 2 to 10 epics.
  - In a greenfield repo with no code, the first ticket of the first epic carries the scaffold (toolchain, start and test commands, one smoke check) together with its first real behaviour. A skeleton is never an epic of its own.
- Write the epics to `## Epics` in `.work/spec-index.md`, one line each (`<epic-slug>: <requirement codes>. not cut.`), and proceed to [slice-epic.md](slice-epic.md).
- Ask only when two groupings fit equally well; under `Mode: empowerment`, take the grouping you recommend and record an `ASK:` note.

## 3. Cut one epic at a time

Cut tickets only for the epic about to be worked. Later epics remain as lines in `## Epics` until their turn — when no ticket is ready and `node <skills folder>/session-progress/scripts/state.mts` lists `Decided, no ticket yet` or names `plan-tickets` on its `Next:` line.
