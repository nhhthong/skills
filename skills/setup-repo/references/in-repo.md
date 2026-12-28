# In-repo setup

Step 4 of [SKILL.md](../SKILL.md) for `Storage: in-repo`: which instruction file gets the `## Agent skills` block, what the block says, `.gitignore`, and which seed templates become `docs/agents/*.md`.

## Instruction file

Pick the file to edit: if `CLAUDE.md` exists, edit it; else if `AGENTS.md` exists, edit it; if neither exists, ask which to create (or create both if the team uses multiple harnesses — see `setup-repo/references/harness/`). Never silently replace an existing file. If an `## Agent skills` block already exists, update it in place and preserve edits around it.

```markdown
## Agent skills

### Issue tracker

[one-line summary of where issues are tracked]. See `docs/agents/issue-tracker.md`.

### Domain docs

[one-line summary of layout: "single-context" or "multi-context"]. See `docs/agents/domain.md`.

### Workflow

[one-line summary: delivery mode, whether the user allows subagents, and where notes live]. See `docs/agents/workflow.md`.
```

## Gitignore

Add `.work/proof/`, `.work/handoff*`, `.work/reports/` and `.work/reviews/*-raw.md` to `.gitignore` (each if absent) so captures, scratch harnesses, handoffs, HTML reports and unfiltered review reports stay out of git while `.work/notes.md`, `.work/spec-index.md`, and `.work/tickets/` remain tracked.

## Seed templates

Write `docs/agents/*.md` from these templates:

- [issue-tracker-github.md](./issue-tracker-github.md), [issue-tracker-gitlab.md](./issue-tracker-gitlab.md), or [issue-tracker-local.md](./issue-tracker-local.md) (replace `<PREFIX>` with the chosen prefix).
- [domain.md](./domain.md)
- [workflow.md](./workflow.md) (fill `Mode`, `Subagents`, `Storage`, `Delivery`, and the commit/branch templates; for delivery `commit`, delete the `pr`-only lines; keep the default role-based `Models` line unless the user overrides it; keep the two reference sections as they are).

For an "other" tracker, write `docs/agents/issue-tracker.md` from scratch using the user's description.
