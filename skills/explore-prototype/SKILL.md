---
name: explore-prototype
description: "Build a throwaway logic, UI, or CLI spike prototype to answer a design question. Use when only a run or a look can settle it."
---

# Explore Prototype

A prototype is **throwaway code that answers one question**. Pick the shape that fits the question:

- **"Does this logic / state model feel right?"** → [playbooks/logic.md](playbooks/logic.md) (single shareable HTML file with free-play buttons and tabbed walkthroughs).
- **"What should this look like?"** → [playbooks/ui.md](playbooks/ui.md) (2–5 structurally different UI variants on one route with a `?variant=` floating switcher).
- **"Does this library / API / query behave as expected?"** → [playbooks/cli-spike.md](playbooks/cli-spike.md) (minimal runnable script in `.work/proof/`).

If ambiguous and the user isn't around, match the surrounding code (backend/state → logic, page/component → UI, library/API check → CLI spike) and state the assumption at the top.

## Rules for all prototypes

1. **Throwaway and clearly marked.** Name files and routes so nobody mistakes them for production; follow existing routing conventions (`/prototype/<name>` for new UI routes).
2. **Trivial to run.** One command (`pnpm ...`, `node ...`, `python3 ...`) or double-clicking a single HTML file.
3. **In-memory by default.** Skip real persistence unless persistence is the question; skip tests, polish, and abstractions.
4. **Surface the state.** Print or render the full relevant state after every action or variant switch.

## Capture when done

Fold any validated decision into real code, then keep `main` clean:

- **Save the artifact:** for logic/UI prototypes worth keeping as primary source, commit them to a throwaway branch (never `main`). Check `docs/agents/workflow.md` or `.work/config.md`: under `Mode: empowerment`, run the branch/commit commands; under `micromanagement` (or no config), print them for the user. Under `Storage: private`, never push the throwaway branch.
- **Record the verdict:** when `.work/` exists, write the settled verdict as a `D-n` line in `.work/notes.md` (with `By:` attribution) and optionally a `note` line pointing to the throwaway branch or `.work/proof/` script. Otherwise report the verdict and evidence in your reply.
