---
name: perf-hillclimb
description: "Optimize a metric iteratively with a frozen benchmark harness and regression gate."
disable-model-invocation: true
metadata:
  credits:
    skill: "hillclimb, perf-issue"
    author: Lauren Tan
    organisation: pstack
    url: "https://github.com/cursor/plugins/tree/main/pstack"
---

# Perf Hillclimb

Iterative, evidence-driven performance optimization on a **frozen harness**. Every kept change must beat noise on the target metric and keep the regression gate green.

## 1. Ground the climb

Read the hot path and architecture before proposing edits. First run `git status --short`: on uncommitted changes, name them and stop, because a rejected try is reverted with git. Read `Mode` from `docs/agents/workflow.md` or `.work/config.md` (none means `micromanagement`). Then fix five things in writing:
- **Workload**: exact realistic input/dataset and concurrency.
- **Metric & direction**: one scalar with unit (e.g. `p50 latency ms, lower is better` or `rows/sec, higher is better`).
- **Compound stop predicate**: a target value **and** a minimum attempt floor (e.g. "reach <= 20 ms AND try at least 5 distinct hypotheses before stopping early on a plateau").
- **Budget**: the most attempts to make, 10 unless the user names another number. The climb ends there even when the target is not reached.
- **Regression gate**: the existing test/correctness command that must stay green on every accepted commit.

## 2. Build, prove, and freeze the harness

1. Write a deterministic benchmark script for the workload.
2. **Prove sensitivity**: run it on two contrasting workloads (e.g. small vs large input, or real vs no-op) to verify the metric moves when real work changes.
3. **Vet the baseline** with `test-benchmark` (profile in a separate run to name the limiter, confirm tuning, check errors, run >= 5 alternating repeats, confirm work happened).
4. Run the regression gate and confirm it is green.
5. **Freeze the harness.** Never edit the benchmark script, input data, or metric definition mid-climb. If you discover a harness flaw, stop, fix the harness, re-establish the baseline, and restart the climb.

## 3. Open the append-only decision log

Record every iteration (baseline, accepted wins, rejected tries, plateaus) via [scripts/log.sh](scripts/log.sh) into a gitignored TSV file (`.work/proof/decision.tsv` when `.work/` exists, otherwise a gitignored scratch path):

```bash
bash <skills>/perf-hillclimb/scripts/log.sh .work/proof/decision.tsv <phase> <decision> <why> <evidence> <result>
```

## 4. Loop: one hypothesis per iteration

Order hypotheses cheapest-first using [references/perf-mantras.md](references/perf-mantras.md) grounded in the current profiler limiter—never guess blindly.

- **Single hypothesis per iteration**: change one architectural or algorithmic lever, measure alternating (baseline vs candidate) runs, and run the regression gate.
- **Parallel exploration**: when testing independent hypotheses in parallel, check `Subagents` first (`ask first`: ask once), isolate each in its own git worktree and brief each worker with [worker.md](../review-code/references/worker.md).
- **Accept rule**: keep a change **only** if the delta clears run-to-run noise (or Mann-Whitney U when ranges overlap) **and** the regression gate is green.
- **Commit or revert**:
  - Accepted: one clean commit per win using explicit `git add <files>` (never `git add -A` or `git add .`). Under `micromanagement`, print the commit command and wait until the user has run it; do not start the next try on uncommitted work. Log `ACCEPT` in `decision.tsv`.
  - Rejected: revert only what this try changed: `git restore <files it edited>`, and remove only the files it created. Any other change in `git status --short` is not yours: stop and ask. Log `REJECT` with the measured numbers and why it missed.

## 5. Push past the first plateau

Do not stop at the first flat run:
1. Re-profile the current best commit—the limiter often shifts after an early win.
2. Pivot to a different mantra category in [references/perf-mantras.md](references/perf-mantras.md).
3. Combine promising near-misses that target different parts of the hot path.
4. Keep code simplifications that hold the number (same median within noise, less code/complexity).

Stop when the compound stop predicate is satisfied or the budget is used up. Report the baseline vs final numbers (medians and ranges for both), total attempts, accepted commits, new limiter, and path to `decision.tsv`.
