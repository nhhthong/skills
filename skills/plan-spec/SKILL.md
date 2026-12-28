---
name: plan-spec
description: "Turn a requirement doc, roadmap or conversation into an indexed spec of requirement codes, or a full spec. Starts on request, or on its own under empowerment mode."
---

**Who starts this.** The user asks for it, or `Mode` in `workflow.md` is `empowerment` and work has reached this step. Otherwise name the command and stop.

Synthesize the source and codebase understanding into a spec. Do NOT interview the user; record gaps as open points.

Read repo config: `docs/agents/issue-tracker.md` and `docs/agents/workflow.md` (via `CLAUDE.md`), or `.work/config.md` when storage is private. If neither exists, tell the user to run `setup-repo`.

## Process

1. **Pick the branch from the source:**
   - **Structured document** (roadmap, numbered requirements, phases with exit criteria): write a **spec index** at `.work/spec-index.md` using [references/spec-index.md](references/spec-index.md). Never copy the source; keep it a pointer.
   - **Conversation or loose docs**: write a **full spec** to the issue tracker (or `.work/spec.md` for a local tracker) using [references/full-spec.md](references/full-spec.md). Apply no label.
2. **Explore existing code** (skip if greenfield). Use the project's domain vocabulary and respect existing ADRs.
3. **Amending an existing spec:** update changed requirements, open points, and decisions in place. Never clobber `## Epics` or existing `## Decisions`; keep existing codes stable and supersede decisions rather than deleting them.
4. **Check and hand off:** with the spec under `.work/`, run `node <skills folder>/session-progress/scripts/state.mts --check spec` until it prints `complete`. Report open points and who owes each answer. Next step: `plan-tickets` (or `plan-challenge` first on high-risk plans).

## Rules

- **Codes:** `R<group>.<n>` for requirements (`R0.<n>` for unnumbered constraints), `M<n>` for metrics.
- **Brownfield & descoped:** mark already-built requirements `✅ (already built, <where>)` and put descoped items under `## Out of scope` (or `✅ (descoped, D-n)`) so `plan-tickets` does not re-cut them.
- **Open points vs silent details:** an undecided value or something required to build is an **open point** (`⚠️` or `❌`), never a default. A detail the source is merely silent on is not an open point — the ticket settles it in its step 2 with a `D-n` line. Mark only the requirement stating the missing value, not other requirements touching the same field. If the source contradicts itself, list both readings as an open point; never pick the newer.
- **Decisions:** record conversation decisions in `.work/notes.md` first as a `D-n` line with `By: user | explore-decide | agent, easy to undo`, then reference that `D-n` in `## Decisions`. Full text lives in one place only (ADR if one exists, else the notes line).
- **Infrastructure:** list components named by the source in first-needed order (`Component | First needed by | Status`). Do not pick new components here; `explore-decide` handles that when a ticket first needs one.
