---
name: explore-decide
description: Research a technical choice and recommend one option. Use when two or more reasonable options exist, an open point or spike blocks a ticket, a library's API is uncertain, or a ticket needs infrastructure not yet in place.
---

# Decide

Turn a choice into a recommendation the user can accept with one word. The user chooses; you do the research.

## Steps

1. **State the question** in one line. Done when it fits on one line and names what it blocks.

2. **Look for an earlier answer.** Search `.work/notes.md` (`D-` and `N-` lines) with `grep -i` and check the ADR titles (`docs/adr/`) for the topic, and read the spec index's decisions. A decision that still binds ends the skill: report it and ask only whether to reopen it.

3. **Research.** Library behaviour: use Context7 if the session has it, otherwise the library's official docs. Anything deeper: call the Skill tool with "dev:explore-research" and wait for the result, because the choice is blocking the work. Every claim carries its source. When documentation cannot answer because only a run can (does the library accept this input, how slow is this path), run it: a throwaway script, or call the Skill tool with "dev:explore-prototype", and keep the output as the evidence. If the question concerns infrastructure, read [INFRA.md](INFRA.md) now. When the choice changes existing code whose shape you do not understand (a guard, a retry, a flag, an odd boundary), call the Skill tool with "dev:explore-why" first: its constraints bind the options.

4. **Compare 2 to 3 options** against the constraints in the spec, the ticket and the repo (existing stack, team skills, hosting). An option the constraints rule out is dropped with the reason. When options are compared on speed or throughput, measure them and call the Skill tool with "dev:test-benchmark": a number from one untuned side decides nothing.

5. **Recommend one.** Word it so that "yes" accepts it. Give the reason in a sentence, and the single biggest cost of the choice. "None of these" and "do not build it" are acceptable recommendations: give your real judgement, not the answer the question leans towards.

6. **Get the choice.** When the constraints leave only one option, record it and go on.
   - `Mode: micromanagement`: wait for the user. A choice that is hard to reverse (a data store, a public API shape, a service boundary, an auth model, how money is handled) is never made without them: set the spike to `Status: waiting`, keep the question open in the spec index, and say which ticket waits.
   - `Mode: empowerment`: there is no person to wait for. Take your recommendation, hard to reverse or not, write it with an `ASK:` line and the rejected options, and go on; the `Always pause` list still stops you.
   - A value the source says an outside person owes (a limit "to be confirmed", a policy "not decided yet") is not yours to choose in either mode: leave its requirement open and, when a spike was cut for it, set the spike to `Status: waiting`. Nothing else waits on it.

7. **Record it once.** Call the Skill tool with "dev:clarify-domain" for the recording rules: one `D-n` decision line in `.work/notes.md` (with the reason, the rejected options, and `By: user` or `By: explore-decide`); an ADR when the three ADR conditions hold or the project's documents require one; the full text in exactly one of them. Then:
   - Close the `spike` ticket that carried the question (`Status: done`, with the decision's id in `## Result`).
   - Change the spec index's open point to ✅ with the decision's id.

   Done when the decision exists in one place, and the spike and open point point to it.

   When research and a run still cannot settle the question and the choice is reversible, record a provisional decision (its body starts with `provisional:` and names what is missing) and build on it: close the spike as `done`, and leave the open point at ⚠️ pointing to the decision's id and to what would settle it. A spike is never left at `ready` once worked: it ends `done` or `waiting`.

Next step: say which ticket the decision unblocks, and `/dev:implement-ticket <ID>` to continue.
