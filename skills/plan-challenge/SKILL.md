---
name: plan-challenge
description: "Falsify a plan or epic with isolated empirical probes before coding. Use for a second opinion on a spec, or when plan-tickets cuts a high-risk epic."
argument-hint: "<epic-slug or plan path>"
---

Stress-test a spec, epic, or ticket breakdown through **isolated empirical falsification** — never LLM-vs-LLM verbal chat debate. Every critique must be proved against the codebase, history, or an executable probe, or it is dropped.

Read repo config (`docs/agents/workflow.md` or `.work/config.md`) for `Mode`, `Subagents`, and `Models` (`adversary:`). Honor `Subagents: ask first` before spawning workers.

## 1. Pick the tier

Count tickets and one-way doors (schema/data migration, public API/contract change, auth/money/permissions, new service boundary, irreversible delete):

- **Tier 0 (skip):** `<= 3` tickets, contained change, zero one-way doors. Record a one-line skip reason in `.work/plans/<slug>/challenge.md` and stop.
- **Tier 1 (single adversary):** 1 one-way door (or a targeted quick check). Spawn 1 isolated read-only subagent using a cross-model entry from `Models` (`adversary:`) if configured.
- **Tier 2 (parallel adversaries):** `> 5` tickets, `>= 2` one-way doors, or `Mode: empowerment` on a non-trivial epic. Spawn 2–3 isolated subagents in one turn; each opens with [worker.md](../review-code/references/worker.md) and never sees another adversary's output:
  1. **Premise & Reframe Breaker:** checks whether the goal is already satisfied, contradicted by ADRs/history, or solvable at a simpler seam.
  2. **Tree & Boundary Adversary:** verifies every plan assumption against real files, types, call sites, schemas, and cross-module contracts.
  3. **Failure & Timing Adversary:** hunts races, partial failures, crash/retry interleavings, ordering hazards, and unsafe rollbacks.

## 2. Admissibility gate

Every adversary receives only the plan/tickets, relevant spec/ADR excerpts, and repo read access (plus write access only to `.work/proof/plan-challenge/` for executable probes). Drop any finding that lacks **one of these three proofs**:

1. **Codebase contradiction:** exact `file:line` plus command output (`rg`, test/type output, schema snippet) disproving a plan assumption.
2. **History / ADR contradiction:** `git log` commit/diff, `docs/adr/`, or `.work/notes.md` entry the plan violates.
3. **Executable probe or failing trace:** a minimal probe (`<= 30` lines) run under `.work/proof/plan-challenge/` with its failing output, OR a concrete step-by-step failing interleaving/crash trace citing named functions and states.

Unproved opinions, style preferences, and hypothetical "what if" worries are dropped and counted only in `Dropped (unproved)`.

## 3. Verdict and round cap

Hard cap: **max 2 rounds** (Round 1 challenge; if `PATCH`, revise the plan and run at most 1 targeted recheck on the patched items). Never loop into back-and-forth debate.

Write `.work/plans/<slug>/challenge.md` containing: tier, models used, surviving findings with their proofs, dropped count, and one verdict:

- **`SURVIVED`:** no blocking proved defect. Proceed to `plan-tickets` or `implement-ticket`.
- **`PATCH`:** proved defects fixable inside the current framing. Patch the plan/tickets, then optionally run Round 2 recheck.
- **`KILL / REFRAME`:** core premise or seam is falsified. Stop and reframe; under `Mode: empowerment`, **pause for the user** before changing the goal or architecture.
