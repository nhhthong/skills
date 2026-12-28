---
name: explore-why
description: "Find why existing code is shaped the way it is, from git history, pull requests, tickets, notes and the other sources the session can reach, with what is known kept apart from what is inferred. Use before changing code you do not understand."
metadata:
  credits:
    skill: why
    author: Lauren Tan
    organisation: pstack
    url: "https://github.com/cursor/plugins/blob/main/pstack/skills/why/SKILL.md"
---

# Explore Why

Find the forces that shaped a piece of code: the bug it answered, the constraint it respects, the decision behind it. `explore-decide` answers how outside libraries work from primary docs; this skill answers why this code is the way it is.

Keep what a source says apart from what you infer. Read [references/sources.md](references/sources.md) before step 3, and [references/epistemics.md](references/epistemics.md) before step 4. Read repo config (`docs/agents/workflow.md` or `.work/config.md`) for `Subagents` and `Models` (`explore:`, default inherit). Honor `Subagents: ask first`; if declined or unavailable, search each reachable source yourself in order.

## Steps

1. **Name the target and the question.** State the code/pattern/decision and what you need to know in one line each. When the user offers a guess ("I assume for performance"), treat it as one candidate to test, not the answer.
2. **Anchor in the code.** Before searching wider, collect:
   - file paths, line ranges, and key symbols;
   - `git blame -L <start>,<end> <file>`, `git log --follow --oneline -- <file>`, `git log -S '<exact text>'`, and `git log -1 --format=%B <commit>`;
   - PR numbers in merge commits (`gh pr view <n> --comments` or `glab mr view`), plus ticket IDs in messages and branch names.
3. **Search each source.** Search notes and source control yourself. When more than two other sources are reachable and subagents are allowed, spawn one subagent per source in parallel using the brief in [references/sources.md](references/sources.md) (otherwise search them sequentially yourself):
   - **Notes (if `.work/` exists):** `grep -i` the module and symbols in `.work/notes.md` for `D-`, `I-`, `F-`, and `N-` lines; check `docs/adr/` titles and `.work/spec-index.md` decisions.
   - **Source control:** read the anchored commits and PRs in full, tracing back past the latest commit.
   - **Other reachable sources:** issue tracker, long-form docs, team chat, error tracking, observability (check session tools; a source with no tool is a gap, not a skip).

   For defensive code (null checks, retries, timeouts, rate limits, flags), search error tracking and incident history first.
4. **Separate what you know.** Assign every finding a tier from [references/epistemics.md](references/epistemics.md) (`Direct`/`Supported` → Found, `Inferred` → Inferred, `Speculative` → Hypotheses, `Unknown` → Unknown with queries searched). Follow unsearched leads, keep competing explanations side by side, and reopen one citation per source to verify it says what you claim.

## Reply

```markdown
**Question:** <one line>

**Found**
- [Direct] <fact>: <citation, with a short quote>
- [Supported] <fact>: <each item and what it adds>

**Inferred**
- <hedged inference>: given <which findings>

**Hypotheses**
- <one-line story>. For: <items>. Against or missing: <what would have to be true>

**Unknown**
- <the question>: searched <where, with which queries>, found <nothing, or only what>

**Sources:** <one line per source: what was searched, and what it returned, "nothing", or "no tool">
**Confidence:** <one or two sentences: which parts rest on Direct evidence vs. inferred/unknown>
```

Leave out Inferred or Hypotheses when empty; keep Unknown even if "nothing open". Before a code change, end with **Preserve**, **Change freely**, **Avoid**, and **Risk**.

When `.work/notes.md` exists (or `.work/` is present), record a reason that took real digging as a `note` (`N-`) line tagged `lesson` or `structure` so step 3 finds it next session.
