---
name: setup-repo
description: "Configure per-repo storage, delivery, mode, tracker, and domain docs."
disable-model-invocation: true
---

# Setup Repo

Scaffold the per-repo configuration the engineering skills assume: **Storage** (`in-repo` | `private`), **Delivery** (`commit` | `pr`), **Issue tracker**, **Domain docs**, **Mode** (`micromanagement` | `empowerment`), **Naming**, **Subagents**, and role-based **Models** (`fast` | `strong` | `inherit`, mapped per `setup-repo/references/harness/`).

Storage and delivery are independent. Explore first, confirm with the user, then write.

## Steps

### 1. Explore (read-only)

Inspect the repo without assuming:

- `git remote -v`, `.git/config`, `git shortlog -sn HEAD | head`: host (GitHub/GitLab) and other contributors.
- `git log --format='%s%n%b' -20` and `git branch -a`: existing commit and branch conventions.
- `AGENTS.md` and `CLAUDE.md` at repo root: does either exist, and is there an `## Agent skills` section?
- `.work/`, `docs/agents/`, `GLOSSARY.md`, `GLOSSARY-MAP.md`, `docs/adr/`: prior setup state.
- `CONTRIBUTING.md`, `.github/pull_request_template.md`, `CODEOWNERS`, CI configs, and root specs/roadmaps.
- Monorepo signals (`pnpm-workspace.yaml`, `package.json` `workspaces`, populated `packages/*/src`).

### 2. Interview (Sections A–G)

Read [playbooks/interview.md](playbooks/interview.md) and walk through Sections A–G in order, leading with recommendations and skipping what exploration already settled.

### 3. Confirm draft

Show the user a complete draft before writing:

- `in-repo`: the `## Agent skills` block for `AGENTS.md` / `CLAUDE.md`, `.gitignore` additions (local `.work/` output), and `docs/agents/{issue-tracker,domain,workflow}.md`.
- `private`: `.work/config.md` and the `.work/` line for `.git/info/exclude`.

### 4. Write

- **In-repo**: read [references/in-repo.md](references/in-repo.md) and write the `## Agent skills` block into `CLAUDE.md` or `AGENTS.md`, add the `.gitignore` entries it lists, and populate `docs/agents/{issue-tracker,domain,workflow}.md` from the seed templates.
- **Private**: write one file, `.work/config.md`, combining the three seed templates under `## Issue tracker`, `## Domain docs`, and `## Workflow` (demote each template's `#` to `##` and `##` to `###`), with `Storage: private`, `<PREFIX>` replaced (for `local` tracker), and `pr`-only lines stripped when `Delivery: commit`. Append `.work/` to `.git/info/exclude`. Touch nothing else in the repo.
- **Both**: create `.work/` (and `.work/tickets/` for `local` tracker). Create `.work/notes.md` with first line `# Notes (format: see .work/config.md)` when `private`, or `# Notes (format: see docs/agents/workflow.md)` when `in-repo`.

### 5. Verify and next steps

- Run `git status --short`: `private` must show no new files; `in-repo` must show only intended files.
- Under `Mode: empowerment` + `in-repo`, commit the setup files; otherwise print the commit command.
- Tell the user config lives in `docs/agents/*.md` (linked from `AGENTS.md` / `CLAUDE.md`) or `.work/config.md` and can be edited directly.
- Next steps: `setup-verify` (app/formal verification skill), `clarify-grill` (no source yet), `plan-spec` (requirement doc), or `implement-ticket` (ticket in hand).
- Upgrading an existing `v2.x` repo: from the repo root run `node <skills>/setup-repo/scripts/migrate-v3.mts` (dry-run) and show the user every `[warn]` line. Then pass `--apply`. It refuses while a reviewed ticket is not delivered: deliver that ticket first, or ask the user before adding `--accept-stale-reviews`. Never write the `Mode` line for them.
- Host differences (how to start a skill, spawn a subagent, map model roles): [Antigravity](references/harness/antigravity.md), [Claude Code](references/harness/claude-code.md), [Codex](references/harness/codex.md).
