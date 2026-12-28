---
name: clarify-ask
description: Turn a decision you can't fully answer into a questionnaire for someone else to fill in.
disable-model-invocation: true
---

Turn something the user can't answer alone into a **questionnaire**: a Markdown document they hand to one person to fill in async, or fill out together in a meeting.

**Grill the send, not the subject.** Interview the user only about the *send* (who it goes to, and what they need back). Skip any detail the user already supplied.

1. **Who is it going to?** If not already given, ask in one exchange for the recipient's role, expertise, and relationship to the user. This sets tone and context depth.
2. **What do you need back?** If not already given, ask in one exchange for the specific decisions or facts needed from this person.
3. **Write the questionnaire.** Draft questions targeting the gap from steps 1–2 using the template below, in plain sentences (`technical-writing`). Save to `.work/questionnaires/<slug>.md` when `.work/` exists, otherwise `questionnaire-<slug>.md` in the current directory, and report the path. Done when every item from step 2 is covered.
4. **Fold answers back (when returned).** When the user brings back a filled questionnaire, record each settled decision as a `D-n` line with `By: user` in `.work/notes.md` (if `.work/` exists) and update matching open points in `.work/spec-index.md` to ✅ with the decision ID.

## Document structure

Frame as a **discovery questionnaire**: order questions most-important-first and group under `##` theme headings when there are more than a handful.

<questionnaire-template>

# <Questionnaire title>

**Purpose:** why this questionnaire exists and the decision riding on it.

**From:** <the user>, **To:** <the recipient>, **How your answers will be used:** <where they go>

## Context

One paragraph orienting a recipient who wasn't in the user's head. Enough to answer well, not a page.

## How to answer

Deadline and rough effort. Partial answers and "I don't know" are useful: flag uncertainty rather than skipping.

## <Theme heading>

One `##` section per theme, questions most-important-first. One idea per question (never compound), with an answer stub directly beneath, and a one-line *why this matters* only where the question could be misread.

<question-example>
### What load is the system expected to handle at launch?

_Why this matters: it decides whether we provision for burst traffic now or defer it._

>
</question-example>

## Anything else?

A closing catch-all: anything we didn't ask that we should know?

</questionnaire-template>
