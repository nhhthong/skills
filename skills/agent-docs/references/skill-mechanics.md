# Skill mechanics

Skill-specific packaging, invocation, and multi-harness rules for [SKILL.md](../SKILL.md).

## Invocation: `auto` vs `type`

Two modes trade context load against cognitive load:

- **Model-invoked (`auto`):** omit `disable-model-invocation` in `SKILL.md`, and omit `allow_implicit_invocation: false` in `agents/openai.yaml`. The `description` stays in context every turn so the agent (or another skill) can invoke it autonomously, and the user can still invoke it manually. Write a model-facing description naming each trigger branch.
- **User-invoked (`type`):** set `disable-model-invocation: true` in `SKILL.md` and `policy.allow_implicit_invocation: false` in `agents/openai.yaml`. Zero context load; the human is the index. Write a concise human-facing summary (~50-90 chars) with trigger lists stripped.

Choose `auto` only when the agent must discover the skill on its own or another skill must invoke it. Shared reference needed by two `type` skills belongs in a plain file outside either skill, or inside a shared `references/` doc.

## Frontmatter and YAML quoting

- `name` must match the folder name (`skills/<name>/`).
- `description` must be `<= 250` characters.
- Double-quote any YAML scalar containing `: `, ` #`, or a leading special character (`[`, `{`, `&`, `*`, `!`, `|`, `>`, `'`, `%`, `@`, `` ` ``, `#`, `- `, `? `).

## Folder layout and reachability

Keep `SKILL.md` compact (`<= 80` lines, `<= 6,000` bytes) and push branch-specific material into sibling folders:

- `references/` — lookup tables, examples, rubrics, and deep dives loaded on demand.
- `playbooks/` — multi-step branch procedures loaded only when that branch fires.
- `scripts/` — runnable helpers (for example `scripts/template.mts`).
- `agents/openai.yaml` — Codex/OpenAI UI metadata (`interface.display_name` in Title Case, `interface.short_description`, and `policy.allow_implicit_invocation: false` for `type` skills).

Every `.md` file inside `skills/<name>/` must be reachable by relative markdown links from `skills/<name>/SKILL.md` so no orphan docs accumulate.

## Multi-harness portability (Antigravity, Claude Code, Codex)

Keep skill prose host-agnostic:
- Never hardcode host-specific slash prefixes (such as `dev:`) inside `skills/`. Refer to other skills by bare name (`explore-how`, `technical-writing`).
- Put host-specific invocation syntax, installation paths, and plugin manifest rules in `setup-repo/references/harness/` (`antigravity.md`, `claude-code.md`, `codex.md`).
- Keep `SKILL.md` frontmatter and `agents/openai.yaml` synchronized so the same skill folder works across Antigravity, Claude Code, and Codex.

## Splitting by invocation and router skills

- **Split by invocation** when a distinct leading word needs its own always-loaded trigger, or another skill must invoke a sub-capability independently.
- **Router skill:** when `type` skills grow past what a human remembers, add one `type` router skill (like `ask-me`) that maps symptoms to skills. A router can only recommend `type` skills; it cannot fire them on the user's behalf.
