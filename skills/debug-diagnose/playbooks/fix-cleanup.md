# Phases 4–6: Instrument, Fix + Regression Test, Cleanup

## Phase 4: Instrument

Each probe must test one specific prediction from Phase 3. **Change one variable at a time.**

Tool preference:
1. **Debugger / REPL inspection** if supported — one breakpoint beats ten logs.
2. **Targeted logs** at boundaries that distinguish hypotheses. Never "log everything and grep".
3. **Tag every debug log** with a unique prefix, e.g. `[DEBUG-a4f2]`, so cleanup is a single `grep`.

**Performance regressions:** logs distort timing. Establish a baseline measurement and vet numbers with `test-benchmark`; once the bottleneck is isolated, iterate with `perf-hillclimb`.

## Phase 5: Fix + regression test

Write the regression test **before the fix**, provided a **correct seam** exists. If the fix is a guard, retry, cast, or caught error, read the root-cause section of [references/premise.md](../references/premise.md) first.

A correct seam exercises the **real bug pattern** as it occurs at the call site. If the only available seam is too shallow (e.g. a unit test that cannot replicate the multi-caller chain), **flag the missing seam as a finding** rather than writing a false-confidence test.

When a correct seam exists:
1. Turn the minimised repro into a failing test at that seam.
2. Watch it fail. If you forced the red via a mutation, `diff` against pristine to prove the mutation landed.
3. Apply the fix and record `F-n` (`for I-<n>: <fix> (unconfirmed)`) in `.work/notes.md` (or inline log).
4. Watch the regression test pass.
5. Re-run the Phase 1 feedback loop against the original (un-minimised) scenario.

## Phase 6: Cleanup

Verify every item before declaring done:

- [ ] Original Phase 1 repro loop is green.
- [ ] Regression test passes (or missing seam is documented).
- [ ] Zero `[DEBUG-...]` instrumentation remains (`grep` the prefix).
- [ ] Throwaway harnesses and `.work/proof/` scratch files cleaned up (or clearly marked if kept as evidence).
- [ ] Winning hypothesis stated in the commit / PR message.
- [ ] `.work/notes.md` (when present) has `I-n`, all `A-n` outcomes, and `F-n` re-appended as `(confirmed)`.
