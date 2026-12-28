---
name: setup-verify
description: "Generate or refresh a project app-verification or formal-verification skill."
argument-hint: "none (create app verify), 'refresh', 'formal', or 'formal refresh'"
disable-model-invocation: true
metadata:
  credits:
    skill: create-verification-skill, maintain-verification-skill, create-formal-verification-skill, maintain-formal-verification-skill
    author: Lauren Tan
    organisation: pstack
    url: "https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md"
---

# Setup Verify

Generate or maintain a project verification skill that an agent can run cold, mid-ticket, to prove changes against the real app (proof level 5 in `test-plan`) or critical formal invariants.

## Project skills directory & storage

1. Read the repo's storage setting (`docs/agents/workflow.md`, or `.work/config.md` when private).
2. Auto-detect the project skills directory per `setup-repo/references/harness/`:
   - **Antigravity / Codex**: `.agents/skills/verify-<app>/`
   - **Claude Code**: `.claude/skills/verify-<app>/`
   - If one directory already exists in the repo and the other does not, match the existing convention.
3. Under `Storage: private`, add the generated skill directory (e.g. `.agents/skills/verify-<app>/` or `.claude/skills/verify-<app>/`) to `.git/info/exclude` so nothing leaks to teammates.

## Route by argument

| Argument | Playbook | Purpose |
|---|---|---|
| *(none)* | [playbooks/app-verify.md](playbooks/app-verify.md) | Create `verify-<app>` to launch, doctor, drive, capture evidence, and clean up the real app. |
| `refresh` | [playbooks/refresh.md](playbooks/refresh.md) | Audit every mapped feature against source and drive every feature live to catch drift and regressions. |
| `formal` or `formal refresh` | [playbooks/formal-verify.md](playbooks/formal-verify.md) | Create or maintain a tool-agnostic formal/property verification skill (TLA+, Kani, CBMC, fuzzing) with mutation-tested checks and `sync commit` triage. |

Read the matching playbook completely and follow it step by step.
