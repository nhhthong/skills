# Leading words and negation

Deep dive on vocabulary levers for [SKILL.md](../SKILL.md).

## Leading words

A **leading word** is a compact concept already strong in the model's pretraining that the agent thinks with while running the document (*lesson*, *fog of war*, *tracer bullets*, *tight*, *red*). Repeated as a token rather than a paragraph, it anchors a whole region of behavior in a few tokens by recruiting priors the model already holds. Coining a custom term works only if you pay definition tokens; reach for an established word first.

A leading word works in two places:
- **In the body (execution):** the agent reaches for the same behavior whenever the token appears, and inside flat reference it focuses attention on a specific class of issue.
- **In a pointer (invocation):** when the same word appears in user prompts, docs, and code, the agent links that shared vocabulary to the target material more reliably.

Refactor verbose restatements into leading words:
- "fast, deterministic, low-overhead" -> *tight* (a *tight* loop).
- "a reproduction you actually believe in" -> *red* (the loop goes *red* on the bug, or it does not).

Grade leading words by whether they beat the model's default: *be thorough* is often a no-op because the model already tries to be thorough-ish; *relentless* or an explicit checkable bar moves behavior.

## Negation

Steering by prohibition drags the forbidden behavior into context and makes it *more* salient, not less. *Don't think of an elephant* activates the elephant; negation is a weak modifier that a strongly activated concept can overrun.

- **Prompt the positive:** state the target behavior ("write one-line comments") so the banned pattern is never spoken.
- **Guardrail exception:** use a prohibition only for a hard boundary you cannot phrase positively, and immediately pair it with the positive target so attention lands on what to do.
