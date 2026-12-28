# Setup Interview (Sections A–G)

Present what exploration found, then walk through Sections A–G in order: one section, one answer, then the next. Lead each section with the recommended answer so the user can accept it in a word. Give a one-line explainer only when the choice genuinely branches. Skip a section when exploration already settled it.

## Section A: Storage

> Explainer: `in-repo` commits the Markdown files (`.work/`, `GLOSSARY.md`, ADRs, `docs/agents/`) so the whole team shares them. `private` adds `.work/` to `.git/info/exclude` and changes nothing else in the repo, so nothing reaches teammates.

Recommend `private` when other people commit to the repo or it has a `CONTRIBUTING.md`; otherwise `in-repo`.

## Section B: Delivery

> Explainer: `commit` puts work on the current branch. `pr` works on a branch and ends in a pull request. Whether skills print git writes for you or run them follows Mode (Section E).

Recommend `pr` when exploration found a PR template, `CODEOWNERS`, protected-branch hints, or a written branch rule; otherwise `commit`. For `pr`, collect the repo's own rules and copy them into `workflow.md` with their source: branch naming, commit convention, PR size cap, PR template, reviewers, anything that must accompany a PR (an ADR, a rollback plan). Ask only for what the repo does not state. Repo rules always win over skill defaults.

## Section C: Issue tracker

> Explainer: The issue tracker is where epics and tickets live. Skills like `plan-tickets`, `plan-spec`, and `implement-ticket` read from and write to it.

Default posture: if `git remote` points at GitHub, propose GitHub; at GitLab, propose GitLab. Otherwise, or if the user prefers, offer:

- **GitHub**: GitHub Issues via `gh` CLI.
- **GitLab**: GitLab Issues via `glab` CLI.
- **Local markdown**: files under `.work/tickets/` (good for new projects, solo work, or external trackers).
- **Other** (Jira, Linear, etc.): ask for a one-paragraph workflow description and record it as prose. Users paste a ticket's text into `implement-ticket`, which writes a local ticket file.

For local markdown, also ask for the ticket id prefix. Recommend the prefix any requirement doc already uses (for example `EC`), else `T`.

## Section D: Domain docs

Skip when storage is `private`: terms and decisions go to `.work/notes.md` (`glossary` notes and `D-n` lines). When `in-repo`, default to **single-context** (root `GLOSSARY.md` and `docs/adr/`) without asking. Offer **multi-context** (root `GLOSSARY-MAP.md`) only when exploration found monorepo signals.

## Section E: Mode

> Explainer: `micromanagement` asks at every real choice and prints git/tracker writes for you to run. `empowerment` takes recommended answers (logging `ASK: ...`), commits, pushes (never forced), opens PRs/issues, starts subagents, and runs reviews automatically. `Always pause` stops both modes.

Recommend `micromanagement`. Ask once, state plainly what `empowerment` authorizes, and note that only a person changes `Mode` later (`setup-repo` is user-invoked so the agent cannot grant itself `empowerment`).

## Section F: Naming

Suggest a template for each and show it filled in with a real or likely ticket of this repo. A repo rule wins and is not asked about; a clear git-history style is suggested first. With neither, suggest:

- **Branch** (`pr` only): `feature/{epic_id}_{ticket_id}_{slug}` (e.g. `feature/12_T-4_export-csv`). Drop `#` from ids, drop `{epic_id}_` when there is no epic, and use `fix/` for bugs.
- **Commit title**: `[{type}] {ticket_id} {what changed}`, at most 72 chars, imperative, no trailing period.
- **Commit body**: 1–5 short `- ` lines saying what changed and why; omit when the title says it all.

Whatever the user picks, keep `{ticket_id}` in the title or body so `git log --grep` finds a ticket's commits.

## Section G: Subagents and Models

- **Subagents**: under `empowerment`, write `allowed` without asking and show it in the draft. Under `micromanagement`, ask once (`allowed` vs `ask first`); explain that `review-code` requires subagents and subagents use extra tokens. Recommend `allowed`.
- **Models**: default to role-based tiers (`explore: fast; review: fast; adversary: strong, fast; design: strong, fast; implement: inherit`), mapped to each harness's concrete models per `setup-repo/references/harness/`. Only ask if the user wants to override specific roles; otherwise show the default line in the draft.
