---
name: test-plan
description: "Choose the minimum proof a ticket needs before code is written: a command that already exists, one test, or tests per risk. Use at the start of a ticket, when asked what tests a change needs, or when a change might need no test at all."
metadata:
  credits:
    source: "pstack (Lauren Tan, MIT): principle-prove-it-works, blast-radius, create-formal-verification-skill"
---

# Test Plan

A ticket needs the **proof** that fits its risk, and no more: a command that goes red when the work is wrong (build, lint, smoke check, or test). Proof levels, "able to fail", and verdicts are defined in [references/proof.md](references/proof.md).

## Steps

1. **Read the ground.** Read the ticket (acceptance criteria, `Requirements`, `Files:`, `Proof:`). Check repo rules, CI config, manifests, and two neighbouring test files for local test commands and style. A project `verify-<app>` skill (from `setup-verify`) also counts as proof for user-facing changes.
2. **Pick the tier.** Answer three questions about the ticket:
   - **Seen**: does a mistake show the moment someone looks (colour, layout, label, build-failing config)?
   - **Undone by code alone**: does reverting the commit restore everything, with nothing stored, sent, migrated or charged?
   - **Contained**: does it leave every trust boundary, shared record and other ticket's behaviour untouched? Requires proof level 2 from [references/proof.md](references/proof.md) (`file:line` of each caller, or an empty caller search).

   | Answers | Tier | Proof |
   |---|---|---|
   | Three yes, no branching/calculation/input checks, and an existing command goes red on error | `check` | That command; write no test (add `No test: <reason>` if docs/rename/config) |
   | Three yes, and code branches, calculates, checks input, scaffolds a project, or holds a behaviour worth keeping | `light` | One test (or one `smoke` test for scaffold) |
   | Any no, or ticket is **severe** (corrupts shared data, grants unwanted access, or destroys data: money, auth, deletes, concurrent writes) | `full` | Tests per risk (step 3); severe tests must be seen failing first (`test-tdd`) |

   Record the two header lines in the ticket header (or top of the plan when there is no ticket file):
   ```
   **Tier:** <check | light | full>
   **Contained:** <yes: file:line or empty caller search | no: what it reaches | no: severe, why>
   ```
   The proof command must exist when the ticket is worked (or be created by it).
3. **For `full`, choose kinds by risk.** Run through [references/choosing.md](references/choosing.md) against the code and spec, then read only the sections for chosen kinds. Leave untriggered kinds out silently; list triggered-but-unneeded kinds under `Not applicable:` with a reason.
4. **Keep architecture rules proven.** When a ticket sets up a rule that fails silently if misconfigured (import boundary, schema isolation), include a check that a deliberate violation fails.
5. **Take expected values from outside the code.** Use spec numbers, worked examples, or literals—never recompute expected values with the code's own logic. Missing spec numbers are open points (`explore-decide` or ask the user). Performance/load/stress tests require a spec number and follow `test-benchmark`.
6. **Respect the repo.** Match existing framework, naming and layout. Small tickets may declare `covered by <ID>` (keeping their own `**Tier:**` line). No new test beats a brittle mock-heavy test: prefer a real command (script, curl, CLI) and state why. Propose a mutation gate only for a stable severe module and ask first.
7. **Self-check and write the plan.** Confirm: every acceptance criterion maps to a row/command including `Proof:`; every expected value cites an external source; `Contained: yes` has level-2 evidence; every chosen kind cites its code/spec trigger. Write under `## Test plan` in the ticket file and proceed (ask only if ambiguous; under `Mode: empowerment`, pick and write an `ASK:` line).

## Plan format

`check`:
```
Proof: <command> exits 0
```

`light` and `full` (include `Not applicable:` for `full` only when a triggered kind is skipped; omit for `light`):
```
Seams: <public boundaries the tests observe, one per line>
Baseline: <touched-area tests for light, full suite for full, or `none` if no code at Base>

| What | Kind | Proof | Expected value comes from |
|---|---|---|---|
| <behaviour> | <kind> | <test name or command> | <spec section, worked example, literal> |

Not applicable:
- <kind>: <reason>
```
A seam is the public boundary a test observes (function signature, route, CLI command, message, page). `test-tdd` uses these seams directly.
