# Harness Adapter: Claude Code

Skills in this repository are written in a host-agnostic dialect. When running in Claude Code, apply this translation table:

| Concept in skill docs | Claude Code equivalent |
|---|---|
| Invoke a skill (`<name>`) | User types `/dev:<name>` (e.g., `/dev:setup-repo`, `/dev:implement-ticket`). Agent loads model-invoked skills via the `Skill` tool with `"dev:<name>"` (`type` skills are started by the user only: name the command and stop; never read `setup-repo` from disk to get around that). |
| Read a bundled skill file (`playbooks/*.md`, `references/*.md`, `scripts/*`) | `Read` relative to the skill directory (`<skills-dir>/<name>/...`). |
| Spawn a subagent | `Agent` tool. Honor `Subagents: allowed \| ask first` in `workflow.md` / `.work/config.md`. |
| Project skills directory (for `setup-verify`) | `.claude/skills/verify-<app>/` (global: `~/.claude/skills/`). |
| Repo instruction entry point | `CLAUDE.md` (pointing to `docs/agents/workflow.md`, `domain.md`, `issue-tracker.md`, and `rules.md`). |
| Model roles (`fast` / `strong` / `inherit`) | `fast` → `sonnet` (or `haiku`), `strong` → `opus`, `inherit` → `inherit`. |
| Frontmatter `disable-model-invocation: true` | Strips description from model context (zero always-on context load); user types `/dev:<name>`. |
| Frontmatter `paths:` (e.g., `design-types`) | Auto-activates when reading/editing matching files. |
