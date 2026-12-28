---
name: design-deepen
description: Scan a codebase for deepening opportunities, build an HTML report, and grill your pick.
disable-model-invocation: true
---

# Design Deepen

Surface architectural friction and propose **deepening opportunities**: refactors that turn shallow modules into deep ones for testability and AI-navigability.

Use `design-modules` for the architecture vocabulary (**module**, **interface**, **depth**, **seam**, **adapter**, **leverage**, **locality**) and its principles (deletion test, "the interface is the test surface", "one adapter = hypothetical seam, two = real"). Never drift into "component," "service," "API," or "boundary."

Check `GLOSSARY.md` for domain terms and `docs/adr/` for settled decisions. When `.work/config.md` says `Storage: private`, read and update `glossary` notes and `D-n` lines in `.work/notes.md` instead of `GLOSSARY.md` or `docs/adr/`.

## 1. Explore

**Scope before scanning (YAGNI).** Weight parts of the codebase that actually change:
- If the user named a module, subsystem, or pain point, start there.
- Otherwise inspect recent commit history (`git log --oneline`) to find hot spots; widen only if changes are scattered.

Read `GLOSSARY.md` (or private notes) and relevant ADRs first. If the area is unfamiliar, run `explore-how` to build a mental model before scanning.

Check `Subagents:` in `docs/agents/workflow.md` or `.work/config.md`. If `ask first`, ask before spawning; otherwise spawn an explorer sub-agent (or explore inline if unavailable). Give it `design-modules` and its red flags reference, and look organically for friction:
- Concepts split across many small modules that force constant bouncing
- Shallow modules whose interface is nearly as complex as the implementation
- Pure helpers extracted only for testability while bugs hide in callers (no **locality**)
- Tightly coupled modules leaking across seams, or code hard to test through its interface

Apply the **deletion test**: if deleting a module concentrates complexity rather than moving it, it is a strong candidate.

## 2. Present candidates as an HTML report

Write a self-contained HTML report to `.work/reports/architecture-review-<timestamp>.html` (or as an artifact in remote/headless environments; fall back to `$TMPDIR` / `%TEMP%` when `.work/` does not exist). Open it only if a local desktop browser opener is available, and always report the absolute path.

Follow [references/html-report.md](references/html-report.md) for the scaffold, offline fallback, diagram patterns, and tone. Render each candidate card with:
- **Files**: involved modules
- **Problem**: one sentence on the friction
- **Solution**: one sentence on what changes
- **Wins**: short bullets in `design-modules` terms (locality, leverage, test surface)
- **Before / After diagram**: side-by-side Mermaid or hand-crafted SVG/CSS
- **Recommendation strength**: `Strong`, `Worth exploring`, or `Speculative`
- **ADR callout** (only if friction justifies reopening a settled ADR)

End with a **Top recommendation** card. Do not propose interfaces yet. Ask *"Which of these would you like to explore?"* when multiple candidates exist; with one, proceed to step 3.

## 3. Grill and hand off

Run `clarify-grill` on the chosen candidate to walk constraints, dependencies, deepened shape, seams, and surviving tests. Keep the domain model current with `clarify-domain` as decisions land (respecting `Storage: private` in `.work/config.md` — write `glossary` and `D-n` notes to `.work/notes.md` instead of `GLOSSARY.md` or `docs/adr/`):
- **New or sharpened domain term?** Update `GLOSSARY.md` (or `.work/notes.md` under private storage).
- **Candidate rejected for a load-bearing reason?** Offer to record an ADR (or `D-n` note under private storage) so future reviews do not re-suggest it.
- **Need alternative interfaces?** Run `design-modules` and its design-it-twice pattern.
- **Deepening approved?** Hand off to `plan-spec` or `plan-tickets` to turn the chosen shape into executable work.
