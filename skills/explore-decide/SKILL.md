---
name: explore-decide
description: Research a technical choice or external library/API against primary sources and recommend one option. Use when options exist, a spike blocks a ticket, docs/API facts are needed, or infrastructure is undecided.
---

# Explore Decide

Turn a technical question or choice into a sourced recommendation the user can accept with one word. The user chooses; you do the research.

Read repo config (`docs/agents/workflow.md` or `.work/config.md`) for `Mode`, `Subagents`, and `Models`. Honor `Subagents: ask first` before spawning workers.

## Steps

1. **State the question** in one line, naming what it blocks (if anything).
2. **Check earlier answers.** If `.work/notes.md` exists, `grep -i` its `D-`, `N-`, `I-`, and `F-` lines; also check `docs/adr/` titles and `.work/spec-index.md` decisions (when present). A still-binding decision ends the skill: report it and ask only whether to reopen it.
3. **Research.**
   - **External libraries, APIs, specs, or standalone research:** follow [references/primary-sources.md](references/primary-sources.md) (pin installed version from lockfile/manifest first; every claim carries its primary source).
   - **Infrastructure:** also read [references/infra.md](references/infra.md).
   - **Only a run can answer:** run a throwaway script or `explore-prototype` and keep the output as evidence.
   - **Existing code you don't understand:** run `explore-why` first; its constraints bind the options.
4. **Compare 2–3 options** against spec, ticket, and repo constraints. Drop ruled-out options with reasons. For speed/throughput claims, measure with `test-benchmark`. (For pure fact-finding with no choice to make, report the sourced findings and stop here.)
5. **Recommend one.** Word it so "yes" accepts it, with a one-sentence reason and the single biggest cost. "None of these" and "do not build it" are valid recommendations.
6. **Get the choice.** If constraints leave one option, record it and proceed.
   - **`Mode: micromanagement` (or no config):** wait for the user. Never settle hard-to-reverse choices (data store, public API, service boundary, auth, money) alone—if a spike ticket exists, set `Status: waiting` and name the blocked ticket.
   - **`Mode: empowerment`:** take your recommendation, record an `ASK:` line with rejected options, and proceed (`Always pause` still stops you).
   - **External-owner values** (limits/policies "to be confirmed"): never invent them in either mode; leave the requirement open and mark any spike `Status: waiting`.
7. **Record it once.** Use `clarify-domain` rules:
   - **With `.work/`:** write one `D-n` line in `.work/notes.md` (`By: user` or `By: explore-decide`), plus an ADR when the 3-part gate holds (full text in one place only). Close any `spike` ticket (`Status: done`, decision ID in `## Result`) and flip the `.work/spec-index.md` open point to ✅ with the ID. If still unsettled but reversible, record `provisional: ...`, close the spike `done`, and leave the open point ⚠️.
   - **Standalone (no `.work/`):** write an ADR if the 3-part gate holds, otherwise report the settled choice and evidence cleanly in your reply.

Next step (when working tickets): name the unblocked ticket and suggest `implement-ticket <ID>`.
