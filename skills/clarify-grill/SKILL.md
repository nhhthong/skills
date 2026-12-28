---
name: clarify-grill
description: "Grill the user relentlessly about a plan, decision, or idea, sharpening terms and recording decisions/ADRs as you go. Use to stress-test thinking, reframe murky problems, or for any 'grill' request."
---

Interview the user relentlessly until you reach a shared understanding. Map the work as a **design tree**: every decision branches into the decisions that hang off it.

Read repo config (`docs/agents/workflow.md` or `.work/config.md`) for `Mode` and `Subagents`. Honor `Subagents: ask first` before spawning explorers.

## Playbooks

- Problem statement is murky or overloaded → run [playbooks/reframe.md](playbooks/reframe.md) first.
- Plan looks plausible on paper but conflates facts with taste → run [playbooks/sharpen.md](playbooks/sharpen.md).

## Rounds

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are settled: questions you can ask *now* without guessing answers you haven't heard. Ask the whole frontier in one round, numbered, with your recommended answer—worded so "yes" accepts it—then wait.

```markdown
❓ **Q1** - **<title>**: <question body, including choices>
➡️ <recommended answer>
```

Each round reshapes the tree: settled decisions push the frontier outward and unblock downstream questions. Never ask a question that depends on another still open in the same round.

## Facts vs. Decisions

Finding *facts* is your job, never the user's. When a frontier question needs a fact from the repo or docs, look it up yourself (or dispatch a read-only subagent if `Subagents` allows—don't block unrelated frontier questions on it). If only running code answers it, settle it with a throwaway script or `explore-prototype`. Put only *decisions* to the user.

## Domain modeling inline

When settling a design, interleave `clarify-domain` by default each round: challenge fuzzy or conflicting terms against `GLOSSARY.md`, update the glossary inline when a term crystallizes, and record each settled decision once (`D-n` in `.work/notes.md` when `.work/` exists, plus an ADR when the 3-part ADR gate holds).

## Finishing and modes

Stop when the frontier is empty and nothing is silently assumed. End with a short list of settled decisions.

- **`Mode: empowerment`:** no person is waiting to answer. Take each recommended answer, write `ASK: <question> -> <answer>` into the active ticket's `## Result` (or `.work/notes.md` when no ticket is active), and continue. Flag the settled plan as requiring `plan-challenge` before `plan-tickets` cuts tickets.
- **Called by another skill:** hand back the settled decisions and continue that skill's next step.
