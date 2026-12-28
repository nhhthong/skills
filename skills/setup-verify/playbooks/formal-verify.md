# Formal & Property Verification Skill

Create or maintain a project skill (`verify-<app>-formal` or `formal-verify-<domain>`) that checks critical state machines, concurrency protocols, or invariants with a model checker or property-based fuzzer.

## Tool selection (tool-agnostic)

Pick the lightest tool that matches the codebase and invariant class:

- **TLA+ / Quint / Alloy**: distributed protocols, state machines, locking, consensus, retries, idempotency.
- **Kani (Rust) / CBMC (C/C++)**: bounded model checking directly over implementation code for panics, overflow, memory safety, and functional invariants.
- **Property-based testing / fuzzing** (`fast-check`, `Hypothesis`, `proptest`, `go test -fuzz`, `cargo-fuzz`): algebraic laws, parser/serializer round-trips, differential checks against a reference model.

## Create flow (`formal`)

1. **Identify invariants from source.** Read the critical state transitions, concurrency boundaries, or data-integrity code. List the exact source files, state variables, transitions, and safety/liveness properties to check.
2. **Build executable spec + harness.** Place the model/harness in the repo's verification folder (e.g. `spec/formal/` or `tests/formal/`) and write the project skill in the detected skills directory (`.agents/skills/` or `.claude/skills/`). The skill must document:
   - Exact command to run the checker/fuzzer and its bounds/seed/timeout.
   - Exact mapping between model states/actions and source `file:line` references.
   - `sync commit`: record the current `git rev-parse HEAD` SHA in the skill header so future maintenance can detect code drift.
3. **Mutation-test "able to fail" (mandatory).** A check that always passes proves nothing. Temporarily inject one deliberate bug per key invariant (in the model, property, or a local copy of the code under test), run the checker, and confirm it produces a real counterexample. Revert the mutation and re-run to confirm green. Record the tested mutation and counterexample summary in the skill or `.work/proof/`.

## Maintain / refresh flow (`formal refresh`)

1. **Detect drift via `sync commit`.** Read the recorded `sync commit` SHA and run `git log --stat <sync-commit>..HEAD -- <modeled-paths>`. Also check whether new states, endpoints, or transitions were added nearby.
2. **Run the checker** as-is first to establish the baseline (pass, counterexample, or tool error).
3. **4-way change triage** for every diff or failure:
   - **Model drift**: product code changed intentionally and the model/spec is stale → update the model and mapping, then re-run.
   - **Harness gap**: the invariant is still right, but bounds, abstractions, or runner scripts cannot exercise the new code → fix the harness and re-run.
   - **Product bug**: the checker found a real invariant violation in product code → report the counterexample and source path; **never** weaken an invariant or shrink bounds to make it pass.
   - **No-op / out of scope**: commits touched modeled files (e.g. formatting, logging) without affecting modeled behavior → note why and advance `sync commit`.
4. **Re-verify "able to fail".** Whenever an invariant or harness changes, run a quick mutation test to confirm the updated check still catches a deliberate violation, revert the mutation, and confirm green.
5. **Advance `sync commit`** only after a clean green run (and no unresolved product bugs). Report the outcome (`clean` | `changed` | `blocked`), triage summary, and updated `sync commit`.

Adapted from pstack (Lauren Tan, MIT): `create-formal-verification-skill`, `maintain-formal-verification-skill`.
