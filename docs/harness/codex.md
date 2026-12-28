# Harness Adapter: Codex / OpenAI Agents

Skills in this repository are written in a host-agnostic dialect. When running in Codex or OpenAI agent harnesses, apply this translation table:

| Concept in skill docs | Codex / OpenAI equivalent |
|---|---|
| Invoke a skill (`<name>`) | User types `$<name>` (or invokes via `agents/openai.yaml` metadata). |
| Implicit invocation control | Controlled by `agents/openai.yaml` (`policy.allow_implicit_invocation: false` mirrors `disable-model-invocation: true`). |
| Read a bundled skill file (`playbooks/*.md`, `references/*.md`, `scripts/*`) | Read relative to the skill folder (`.agents/skills/<name>/...`). |
| Spawn a subagent | Use the harness's subagent/delegation tool; if subagents are unavailable, fall back to sequential execution (except `review-code`, which stops with `not-run:` rather than self-reviewing). |
| Project skills directory (for `setup-verify`) | `.agents/skills/verify-<app>/`. |
| Repo instruction entry point | `AGENTS.md`. |
| Model roles (`fast` / `strong` / `inherit`) | Map to the configured harness models (`inherit` by default). |
