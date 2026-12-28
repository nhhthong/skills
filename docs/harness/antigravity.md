# Harness Adapter: Antigravity (`agy` / Antigravity IDE)

Skills in this repository are written in a host-agnostic dialect. When running in Antigravity, apply this translation table:

| Concept in skill docs | Antigravity equivalent |
|---|---|
| Invoke a skill (`<name>`) | User types `/<name>` (e.g., `/setup-repo`, `/implement-ticket`). Agent loads via `lookup_skill` / `lookup_skills` using the bare skill name (no `dev:` prefix). |
| Read a bundled skill file (`playbooks/*.md`, `references/*.md`, `scripts/*`) | `get_skill_resources` or `view_file` using the installed skill path (`.agents/skills/<name>/...` or `~/.gemini/antigravity/skills/<name>/...`). |
| Spawn a subagent | `invoke_subagent` (`TypeName: "research"` for read-only reviewers/explorers, `"self"` when write tools are required). Pass `Model: "inherit"` unless the user requested a specific tier. |
| Project skills directory (for `setup-verify`) | `.agents/skills/verify-<app>/` (global: `~/.gemini/antigravity/skills/`). |
| Installed plugins / skills probe (`setup-tools`) | `agy plugin list`, `.agents/skills/`, `~/.gemini/antigravity/skills/`. |
| Repo instruction entry point | `AGENTS.md` (and `CLAUDE.md` if present). |
| Model roles (`fast` / `strong` / `inherit`) | `fast` → `flash`, `strong` → `pro`, `inherit` → `inherit` (only override `inherit` when explicitly configured by the user). |
| Claude-only frontmatter (`paths:`, `argument-hint:`) | Ignored by Antigravity; activation relies on `description`. Keep `type` skill descriptions under ~60 chars because all skills appear in `<skills>`. |
| `disable-model-invocation: true` | Treated as user-invoked by convention; still visible in `<skills>`, so keep one-line summary concise. |
| Interactive browser / `/tmp` HTML preview | In remote sandboxes without `xdg-open`, save HTML reports as artifacts or under `.work/reports/` rather than calling `open`/`xdg-open`. |
