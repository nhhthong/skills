# Session Handoff

Write a handoff document summarising the current conversation so a fresh agent can continue without re-discovering context.

## Where to save

- If `.work/` exists in the repo, save to `.work/handoff.md`.
- Otherwise, save to the OS temp directory (`$TMPDIR`, else `/tmp`; `%TEMP%` on Windows) as `handoff-<timestamp>.md` so nothing untracked lands in the repo.
- Always print the absolute path clearly in your reply.

## Steps

1. **Stop at a safe point first.** Finish or back out of the step in progress, and start nothing new.

2. **Handle uncommitted work.** When the tree holds uncommitted changes, commit them as `wip: <what>` according to the `Mode:` line in `docs/agents/workflow.md` or `.work/config.md`:
   - Under `micromanagement` (or when no `Mode` line exists): print the exact `git add` and `git commit` commands for the user to run.
   - Under `empowerment`: run them yourself (never force-push).

3. **Write the handoff document** with these sections:
   - **Intent**: what the work is for, in one or two lines.
   - **Where it stopped**: the current step, what is verified (with the exact proof command), and what is not yet verified.
   - **On disk or only in this conversation**: changed files and their state (`git status --short`), plus any decisions made in this chat that no file records yet.
   - **First action on resume**: one concrete command or step.
   - **Gotchas**: what cost this session time.
   - **Suggested skills**: name the skills the next session needs using bare skill names, noting which are auto-invoked by the agent (e.g., `debug-diagnose`) and which are user-typed (`type` skills, e.g., `setup-repo`, `session-retro`).

4. **Keep it lean and safe.**
   - Do not duplicate content already captured in specs, plans, ADRs, issues, commits, or diffs — reference them by path or URL instead.
   - Redact any sensitive information (API keys, tokens, passwords, or PII).
   - If the user passed a focus or note with `handoff`, tailor the document to what the next session will do.
