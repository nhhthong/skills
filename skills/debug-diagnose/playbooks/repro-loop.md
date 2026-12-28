# Phases 1–3: Repro Loop, Minimise, Hypothesise

## Phase 1: Build a tight feedback loop

**This is the skill.** Everything else is mechanical. If you have a tight, red-capable pass/fail signal for _this_ bug, bisection, hypothesis-testing, and instrumentation just consume it. Spend disproportionate effort here.

Start with a **failing test** at the seam that reaches the bug, or a **curl / HTTP / CLI script** whose output you check. Read [references/loops.md](../references/loops.md) when neither reaches the bug, the bug is flaky, the loop is slow, or you cannot build one.

If a human must drive the repro, copy `scripts/hitl-loop.template.mts` from this skill folder into `.work/proof/` (creating `.work/proof/` if needed) and run it with `node`. Never edit the template inside the skill directory.

### Completion gate

Phase 1 is done only when you can name **one command** you have **already run at least once** (show the redacted invocation and output), and it is:

- **Red-capable**: drives the bug's actual code path and asserts the user's exact symptom (goes red on this bug, green once fixed).
- **Deterministic**: same verdict across runs (or a pinned high repro rate for flakes).
- **Fast**: seconds, not minutes.
- **Agent-runnable**: unattended, or structured via the `.work/proof/` HITL copy.

If you catch yourself reading code to build a theory before this command exists, **stop**. No red-capable command, no Phase 2.

## Phase 2: Reproduce + minimise

Run the loop and watch it go red. Record `I-n` in `.work/notes.md` (normalized error + module ` :: ` symptom; reuse an existing `I-n` with `(seen again)` if matched; tag with ticket id if applicable). If `.work/notes.md` does not exist, track `I-n` inline in the session.

Confirm:
- The loop reproduces the user's exact failure mode, not a nearby error.
- It reproduces across runs with the exact symptom captured.

**Minimise**: shrink the repro to the smallest scenario that still goes red. Cut inputs, callers, config, data, and steps one at a time, re-running after each cut. Done when removing any remaining element makes the loop go green. Do not proceed until reproduced **and** minimised.

## Phase 3: Hypothesise

Generate **3–5 ranked, falsifiable hypotheses** before testing any. If you cannot trace how the failing path runs, run `explore-how` on that path first.

> Format: "If `<X>` is the cause, then `<changing Y>` will make the bug disappear / `<changing Z>` will make it worse."

Discard any hypothesis without a concrete prediction.

**Checkpoint (Mode-aware):**
- In `micromanagement` (or when no `Mode` is configured): present the ranked list and **yield** so the user can re-rank or rule out hypotheses with domain knowledge.
- In `empowerment`: log the ranked list (`ASK:` / session note) and proceed immediately with `#1`.

After testing each hypothesis, append `A-n` (`for I-<n>: <tried> -> failed|partial|worked`) to `.work/notes.md` (or inline log). When two attempts sharing one belief fail, read [references/premise.md](../references/premise.md) before the next attempt.
