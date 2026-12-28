---
name: technical-writing
description: "Write or polish docs people read (README, ADR, how-to, PR body, commit, reply): pick a doc type, write plain sentences, cut AI tells. Use when writing human docs, unslopping text, or re-pitching an unclear message."
---

# Technical writing

Write so a tired engineer understands on the first read. After drafting, run the anti-AI-tell pass in [references/unslop.md](references/unslop.md). For documents an agent reads (`SKILL.md`, `AGENTS.md`, `CLAUDE.md`), use `agent-docs` instead.

If the user says a prior message did not land, stop and re-pitch the core point in plain English: lead with the concrete outcome or decision, drop jargon, and keep it short.

Three rules sit above everything else:
- **Cut every word that does no work.** If the sentence survives without a word, delete it.
- **Use the short, everyday word.** "Use", not "utilize"; "do", not "perform"; "many", not "numerous".
- **Sound human.** When a rule makes a sentence stiff, fix it another way or leave it alone.

Use the codebase as your word list: write the real symbol, file, flag, or command name, and match `GLOSSARY.md` when present.

## 1. Pick one doc type (Diátaxis)

| | Learning | Work |
|---|---|---|
| **Action** | Tutorial | How-to |
| **Understanding** | Explanation | Reference |

- **Tutorial:** Name what the reader builds; every step gives a visible result. Link background instead of explaining inline.
- **How-to:** Steps to a goal for a competent reader. Action only, named by task ("How to rotate the signing key").
- **Reference:** Facts for lookup (options, limits, errors). No opinion or hedging; mirror the code's structure.
- **Explanation:** One bounded topic and its "why" (decisions, constraints, trade-offs). Opinion belongs here only.

Do not mix types in one doc; split and link instead.

## 2. Write to the reader

- Use "you" and present tense; reserve "will" for future events.
- Use active voice ("the compiler checks", not "is checked") unless the actor does not matter.
- Write instructions as commands ("Run `npm test`."), putting the condition first ("To delete the branch, run..."). Put the common case before exceptions, and warnings before the step they guard.
- Never write "simply", "easy", "quickly", or "please" in a procedure.
- Use sentence case for headings (verb phrases for tasks). Make link text name the destination, never "click here".
- Use numbered lists for sequences and bullets for unordered items; keep items parallel. Put code, paths, and commands in backticks.

## 3. Keep sentences unambiguous

- **One thought per sentence.** Mix short sentences with medium ones for rhythm. Split any instruction over ~20 words, or any multi-clause sentence that forces backtracking; keep a longer sentence only if it carries one clear thought cleanly.
- **Keep articles and verbs.** Do not drop "the"/"a" or a second verb ("Phase 1 moves the converters and Phase 2 moves the runtime").
- **One name per concept and action.** Call each thing and action by one word everywhere ("start" throughout, not "start" then "initiate").
- **Place modifiers carefully.** Keep "only" and "not" next to the word they modify. Break up long noun strings. Make every "it", "they", and "this" point to one obvious noun.
- **Be concrete.** Not "schema changes can cause issues", but "a column rename fails the build". Use periods instead of semicolons, write "a, b, or both" instead of slashes, and skip idioms or Latin abbreviations.

## 4. Pull requests, commits, and polish

Every rule except Diátaxis applies to PR bodies, commit messages, and replies. Keep a PR body readable in under a minute: link logs and tables instead of pasting them, and verify every count or file-tree claim against the commit. Finish by checking [references/unslop.md](references/unslop.md) to strip AI tells.
