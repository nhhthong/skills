# Design It Twice

When the user wants to explore alternative interfaces for a chosen deepening candidate, use this design-it-twice pattern. Based on "Design It Twice" (Ousterhout): your first idea is unlikely to be the best.

Uses the vocabulary in [SKILL.md](../SKILL.md): **module**, **interface**, **seam**, **adapter**, **leverage**.

## Process

### 1. Frame the problem space

Before designing alternatives, write a user-facing explanation of the problem space for the chosen candidate:

- The constraints any new interface must satisfy
- The dependencies it relies on, and which category they fall into (see [deepening.md](deepening.md))
- A rough illustrative code sketch to ground the constraints (not a proposal)
- A **rubric** of 3 to 6 criteria to grade each design against (e.g., entry points callers must learn, what a test can reach through the interface, where a new requirement lands). Keep the rubric hidden from the designer agents; use it in Step 3.

Show this to the user, then proceed to Step 2.

### 2. Produce radically different designs

Check `Subagents:` in `docs/agents/workflow.md` or `.work/config.md`. If `ask first`, ask the user before spawning sub-agents.

**Parallel sub-agents (preferred):** Spawn 3+ sub-agents in parallel. Spread them across model roles from the `Models:` line in `docs/agents/workflow.md` or `.work/config.md` (`strong` and `fast` in turn, and across different model vendors/families when available), because one model tends to reach for the same shape.

Prompt each sub-agent with a separate technical brief (file paths, coupling details, dependency category from [deepening.md](deepening.md), what sits behind the seam). Include both [SKILL.md](../SKILL.md) vocabulary and `GLOSSARY.md` vocabulary. Tell each agent not to hedge toward the middle and assign a distinct constraint:

- Agent 1: "Minimize the interface: aim for 1–3 entry points max. Maximise leverage per entry point."
- Agent 2: "Maximise flexibility: support many use cases and extension."
- Agent 3: "Optimise for the most common caller: make the default case trivial."
- Agent 4 (if applicable): "Design around ports & adapters for cross-seam dependencies."

Each design must output:
1. **Usage first**: two or three real call sites from this codebase, written before the interface. When usage and interface disagree, change the interface.
2. **Interface**: types, methods, params, invariants, ordering, error modes.
3. **Hidden implementation**: what sits behind the seam.
4. **Dependency strategy and adapters** (see [deepening.md](deepening.md)).
5. **Trade-offs**: where leverage is high and where it is thin.

**Single-agent fallback:** If sub-agents are unavailable or the user declines them, produce 2–3 designs sequentially using the same constraints above. Explicitly commit to each constraint in turn without carrying over the previous design's shape, then evaluate all of them against the Step 1 rubric.

### 3. Judge, present and compare

When sub-agents are available, spawn one read-only **judge** sub-agent with the rubric and the designs labelled by number only. Run the judge on a different model role or vendor from your own (e.g., `strong` vs `fast`, or cross-vendor when available) so it does not share your bias; if no other model is available, note that explicitly. Meanwhile, score every design yourself. Agreement confirms the base; disagreement signals bias or an ambiguous rubric—read both rationales before deciding.

Present designs sequentially so the user can absorb each one, then compare them by **depth** (leverage at the interface), **locality** (where change concentrates), and **seam placement**.

Give an opinionated recommendation: name the base design and why. Then **graft**: scan each other design once for one or two parts worth porting, and fold them into the base by hand so it stays one coherent design. If designs converged, recommend that shape with no graft. If designs diverged wildly, Step 1 was under-specified—sharpen the constraints and re-run Step 2 rather than averaging.

Screen the base against [red-flags.md](red-flags.md) before recommending it, and every other design before grafting from it.

The judge, rubric, and graft steps are adapted from pstack (Lauren Tan, MIT): `arena`, `architect`.
