# Issue tracker: GitLab

Issues and specs for this repo live as GitLab issues. Use the [`glab`](https://gitlab.com/gitlab-org/cli) CLI for all operations. Commands that write are printed for you to run under `micromanagement` and run by the skill under `empowerment`: see `Tracker and pull request writes` in `workflow.md` (or `.work/config.md` when private).

## Conventions

- **Create an issue**: `glab issue create --title "..." --description "..."`. Use a heredoc for multi-line descriptions. Pass `--description -` to open an editor.
- **Read an issue**: `glab issue view <number> --comments`. Use `-F json` for machine-readable output.
- **List issues**: `glab issue list -O json` with appropriate `--label` filters.
- **Comment on an issue**: `glab issue note <number> --message "..."`. GitLab calls comments "notes".
- **Apply / remove labels**: `glab issue update <number> --label "..."` / `--unlabel "..."`. Multiple labels can be comma-separated or by repeating the flag.
- **Close**: `glab issue close <number>`. `glab issue close` does not accept a closing comment, so post the explanation first with `glab issue note <number> --message "..."`, then close.
- **Merge requests**: GitLab calls PRs "merge requests". Use `glab mr create`, `glab mr view`, `glab mr note`, etc., the same shape as `gh pr ...` with `mr` in place of `pr` and `note`/`--message` in place of `comment`/`--body`.

Infer the repo from `git remote -v`; `glab` does this automatically when run inside a clone.

## When a skill says "publish to the issue tracker"

Create a GitLab issue.

## Ticket ids

GitLab issue 12 has the id `GL-12` in local ticket files, notes and commit titles: `.work/tickets/tracked/GL-12-<slug>.md`. Pass the bare number to the CLI. The scripts read no file named by a bare number.

## When a skill says "fetch the relevant ticket"

Run `glab issue view <number> --comments`.

## Types, parents and blocking

- **Type**: one label per issue, named `epic`, `feature`, `task`, `bug` or `spike`.
- **Epic and tickets**: the epic is a parent issue; each ticket carries `Part of #<epic>` at the top of its description.
- **Blocking**: the `/blocked_by #<n>` quick action posted as a note (`glab issue note <child> --message "/blocked_by #<blocker>"`). Native blocking links are a Premium/Ultimate feature; on the free tier put a `Blocked by: #<n>, #<n>` line at the top of the description.
- **Status**: open issue means `ready` or `in-progress`; an `in-progress` label marks the one being worked. Closed means `done` (or `dropped` with a closing note saying so).
