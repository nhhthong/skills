# Sharpen Playbook

Use this playbook when a plan or decision looks plausible on paper but feels soft, ungrounded, or conflates taste with testable claims.

## 1. Four lenses

Pass the proposal through four distinct lenses, surfacing one concrete gap per lens (skip a lens only if it genuinely has no gap):

1. **Invariants & failure modes:** what must never break, what happens on partial failure, retry, or stale state?
2. **Boundaries & ownership:** which module/service owns the truth, what crosses the seam, and who pays the migration cost?
3. **Incentives & operator reality:** what happens under real traffic, on-call debugging, or a busy user's worst day?
4. **Reversibility & scope:** which choices are one-way doors vs two-way doors, and what can be cut without losing the core bet?

## 2. External Objective Oracle

Name the **external objective oracle** that can falsify the plan outside anyone's opinion: a real user action, a benchmark, a contract test, production telemetry, a replay against historical data, or a throwaway prototype (`explore-prototype`). If no oracle exists, the proposal is underspecified—define one before committing.

## 3. Experiment vs. Preference split

Separate every open question in the frontier into two buckets before asking the user:

- **Experiment (fact):** answerable by code reading, docs, a spike, or a benchmark. Do not ask the user—run the experiment or dispatch a read-only subagent, then report the result.
- **Preference (decision):** genuinely a product, risk, or trade-off call with no single objective answer. Put these to the user with a recommended default.

## Exit

Return the remaining Preference questions to `clarify-grill` as the next frontier round, and record any settled constraints via `clarify-domain`.
