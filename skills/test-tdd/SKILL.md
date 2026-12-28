---
name: test-tdd
description: "Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions \"red-green-refactor\", or wants integration tests."
---

# Test-Driven Development

TDD is the red → green (→ refactor) loop. This skill makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Consult every section before and during the loop, not after.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification ("user can checkout with valid cart") and survives refactors because it doesn't care about internal structure.

- Read [references/tests.md](references/tests.md) before writing your first test or when unsure whether a test checks behavior vs implementation.
- Read [references/mocking.md](references/mocking.md) when a seam touches an external dependency or needs a stub/fake.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at named seams.** Before writing any test, write down the seams under test. No test is written at a seam you did not name.

If the ticket's test plan (from `test-plan`, under `## Test plan`) names the seams, use them. Otherwise pick the highest public interface that observes the behaviour, give each seam a one-line note on what it catches and what it misses, and go on. Ask the user only when the interface is ambiguous or two sets of seams fit equally well.

When the shape of that interface is itself in question (how deep the module is, where the seam belongs, what the interface should expose), consult `design-modules` for the shared vocabulary (module, interface, depth, seam, adapter, leverage, locality).

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor without changing behavior.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`), so it passes by construction. Expected values must come from an independent source of truth: a known-good literal, a worked example, or the spec.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behavior and couple to structure before understanding the code. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet**.

## Rules of the loop

- **Red before green.** Write the failing test first, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **Red for the right reason.** Run the new test before the code exists and read the failure: it must fail on the behaviour the slice adds or the bug's exact symptom. A test that passes, or fails on a typo, import, or fixture, is fixed before any production code changes.
- **Tests hold the expected behaviour.** Change an existing test or loosen an assertion only when the expected behaviour itself changed, and name the ticket line that changed it. A test that disagrees with new code is evidence about the code first.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **When to refactor.** When running `test-tdd` standalone, clean up duplication or structure once tests are green and re-run them to confirm they stay green. When running inside `implement-ticket`, keep the loop strictly red → green and defer cleanup refactoring to `review-code`.
