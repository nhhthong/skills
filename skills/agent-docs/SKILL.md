---
name: agent-docs
description: Write or tighten documents agents read (SKILL.md, AGENTS.md, CLAUDE.md, and linked references).
disable-model-invocation: true
---

# Agent docs

Actionable checklist for writing any document an agent consumes (`SKILL.md`, `AGENTS.md`, `CLAUDE.md`, or a linked reference). Packaging differs; the levers do not. For skill packaging, frontmatter, invocation, and multi-harness layout, read [references/skill-mechanics.md](references/skill-mechanics.md). For compact vocabulary and avoiding prohibition traps, read [references/leading-words.md](references/leading-words.md). For proving a doc change actually improves agent behavior, read [references/eval.md](references/eval.md).

## 1. Spend the two loads deliberately

- **Context load** (always-loaded `AGENTS.md` lines, `auto` skill descriptions): costs tokens and attention on every turn. Prune ruthlessly.
- **Cognitive load** (what the human must remember to invoke): spend it where human judgment decides when to start; eliminate it where the agent must discover the doc itself.

## 2. Sharpen every context pointer

A context pointer names out-of-context material and the condition for loading it (a skill `description`, a link in `AGENTS.md`, or a link to `references/`).
- Front-load the leading word that triggers loading.
- List one trigger per genuinely distinct branch; collapse synonyms.
- Cut identity already carried by the body.
- If a must-have doc fails to fire, sharpen the pointer wording first; inline the content only if sharpening fails.

## 3. Enforce the information hierarchy

Place every piece on the lowest rung that still fires reliably:
1. **In-file steps:** ordered actions the agent performs.
2. **In-file reference:** flat rules or lookup tables needed on every branch.
3. **Disclosed reference:** pushed into `references/` or `playbooks/` behind a pointer, loaded only when that branch fires.

- **Progressive disclosure:** inline what every branch needs; disclose branch-specific material so steps stay legible and do not drown in sprawl.
- **Co-location:** keep a concept's definition, rules, and caveats under one heading rather than scattered.

## 4. Bound steps with checkable, demanding criteria

- End each step on an observable **Done when** criterion so the agent cannot rush into later steps (premature completion).
- Prefer **exhaustive** demand ("every modified file checked" beats "produce a list") to drive real legwork.
- If a step is irreducibly fuzzy and visible later steps still cause rushing, split the sequence across a real context boundary (a handoff or subagent dispatch).

## 5. Prune ruthlessly

- **Single source of truth:** keep each rule in one place; link instead of duplicating.
- **Do not cache cheap lookups:** leave `package.json` scripts, directory trees, and `--help` output to the environment. Document only unwritten conventions, rationale, and gotchas.
- **Hunt no-ops:** delete any sentence the model already obeys by default. Test against behavior, not taste; delete the whole sentence rather than trimming words.
- **Positive steering:** state the target behavior rather than listing forbidden behaviors (see [references/leading-words.md](references/leading-words.md)).

## Verification bar

Before calling an agent-doc edit done:
1. Every pointer names its branches without synonyms and stays within budget (`<= 250` chars for skill descriptions).
2. Every `SKILL.md` stays `<= 80` lines and `<= 6,000` bytes; every leaf `.md` under a skill folder is reachable by relative link from `SKILL.md`.
3. Zero host-specific command prefixes (such as `dev:`) appear in skill prose; harness differences point to `setup-repo/references/harness/`.
4. Run the repo's validator (for example `node scripts/check-skills.mts`) and, for high-impact rule edits, run a blinded A/B check per [references/eval.md](references/eval.md).
