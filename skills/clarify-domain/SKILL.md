---
name: clarify-domain
description: Build and sharpen a project's domain model. Use when discussing codebase terminology, writing or editing a GLOSSARY.md, or recording a decision or an ADR.
---

# Domain Modeling

Actively build and sharpen the project's domain model as you design: challenge fuzzy terms, test edge-case scenarios, and write glossary entries and decisions the moment they crystallize. (Merely reading `GLOSSARY.md` for vocabulary is not this skill.)

## Storage and layout

Check repo config (`docs/agents/workflow.md` or `.work/config.md`) for `Storage`:

- **Default (in-repo):** `GLOSSARY.md` at root (or per context via `GLOSSARY-MAP.md` — see [references/glossary-format.md](references/glossary-format.md)) and ADRs in `docs/adr/`. Create files lazily when the first term or ADR is needed.
- **`Storage: private`:** create neither `GLOSSARY.md` nor `docs/adr/`. Record resolved terms as `note` lines tagged `glossary` and decisions as `D-n` lines in `.work/notes.md`.
- **No `.work/` directory:** skip `.work/notes.md` writes (do not create `.work/`). Record qualifying decisions as ADRs and return non-ADR decisions in your reply.

## During the session

- **Challenge against the glossary:** when a term conflicts with `GLOSSARY.md`, call it out immediately ("Your glossary defines 'cancellation' as X, but you seem to mean Y. Which is it?").
- **Sharpen fuzzy language:** when overloaded words appear ("account"), propose canonical terms ("Customer or User?").
- **Probe with concrete scenarios:** invent edge-case scenarios that force precision on concept boundaries.
- **Cross-reference with code:** when a stated rule contradicts the implementation, surface the conflict and ask which is right.

## Updating GLOSSARY.md inline

Capture resolved terms immediately using [references/glossary-format.md](references/glossary-format.md). Record only project-specific terms that caused confusion or that a new reader would misread without the entry. Keep `GLOSSARY.md` free of implementation details.

## ADRs and recording decisions once

Offer an ADR only when the 3-part gate in [references/adr-format.md](references/adr-format.md) holds (hard to reverse, surprising without context, result of a real trade-off) or project docs require one. Follow [references/adr-format.md](references/adr-format.md) for numbering and format.

When `.work/` exists, every settled decision also gets a `D-n` line in `.work/notes.md`, whether or not it gets an ADR:

- **Single source of truth:** full text lives in the ADR if one exists, otherwise in the `D-n` line. Everywhere else (spec index, tickets) write only the ID and one line.
- **Attribution:** end every `D-n` line with one of:
  - `By: user` — the user chose or accepted it.
  - `By: explore-decide` — `explore-decide` compared options when no user was present.
  - `By: agent, easy to undo` — small reversible choice; never for a data store, public API, service boundary, auth, or money (those go through `explore-decide`).
- **Contradiction check:** before recording, `grep -i` `.work/notes.md` (if present) and `docs/adr/` titles for the topic. If an earlier decision contradicts the new one, show both and let the user choose—never silently overwrite. Record superseding outcomes as a new `D-n` starting with `supersedes D-<old>:`; keep the old line and add a superseded status note to the old ADR if any.
