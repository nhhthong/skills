---
name: explore-how
description: "Explain how a part of this codebase works: its flow, its pieces, where they live and what is easy to get wrong. Use for 'how does X work', a walkthrough before changing code, or 'where should this live'. For why it is so, use explore-why."
metadata:
  credits:
    skill: how
    author: Lauren Tan
    organisation: pstack
    url: "https://github.com/cursor/plugins/blob/main/pstack/skills/how/SKILL.md"
---

# Explore How

Build the mental model a senior engineer needs to start working in an area of this repo: enough to change it safely, not a tour of every line. `explore-why` answers why the code is shaped this way; `explore-decide` answers questions about outside libraries and primary docs.

All exploration is read-only. Read repo config (`docs/agents/workflow.md` or `.work/config.md`) for `Subagents` and `Models` (`explore:`, default inherit). Honor `Subagents: ask first` before spawning workers; if declined or unavailable, fall back to exploring each angle sequentially yourself.

## Steps

1. **Size the question.** When the scope is vague, state your reading in one line and go on; the user can redirect.
   - **Simple** (one module, one function, a narrow question): read the code yourself (or in one subagent if reading would crowd your context), then go to step 3.
   - **Wide** (a subsystem across many files or services, a cross-cutting feature, an architecture overview): go to step 2.

   When in doubt, take the simple path. Done when the size is chosen.

2. **Explore in angles (Wide only).** Split the question into 2 to 4 distinct slices (e.g. request path, storage, background jobs, error handling). Spawn one subagent per angle in a single turn using the explorer brief in [references/explainer.md](references/explainer.md)—or trace each slice yourself under single-agent fallback. Done when every slice has reported.

3. **Explain.** Write the explanation in the shape [references/explainer.md](references/explainer.md) gives.
   - **Simple:** write directly from the code you read.
   - **Wide:** merge the slice reports into one narrative; where two reports disagree, read the code and settle it, and keep unresolved open questions visible.

   Done when every claim about the flow names its `file:symbol` and nothing contradicts the code.

When `.work/notes.md` exists (or `.work/` is present), record any fact that took real tracing (where a flow starts, a hidden dependency, a trap) as a `note` line tagged `structure` or `gotcha`, so the next session finds it.
