# Changelog

Built on [Matt Pocock's skills](https://github.com/mattpocock/skills); v2 ideas from [Lauren Tan's pstack](https://github.com/cursor/plugins/tree/main/pstack). [Semantic Versioning](https://semver.org/).

## [Unreleased]

- `test-plan` and `wizard` install with `npx skills add` again: their descriptions were invalid YAML. `npm run check` now catches it.
- `state.mts` and `check-tickets.mts` run from a symlinked skills folder instead of printing nothing and exiting 0.
- Tracker tickets have the ids `GH-12` and `GL-12`; a file the scripts cannot read as a ticket is reported.
- A ticket in review no longer hides the next ready one.
- Full specs (`spec.md`) are read by the state command and the linter, so later epics are not skipped.
- `--branch` for `--can-deliver` and `--snapshot`; `implement-spec` uses it, so the gate compares the integration branch.

## [2.4.0] - 2026-12-23

A review that did not happen can no longer pass as one.

**Upgrading:** a ticket in progress needs the new header lines before delivery; earlier `full` tickets show under `Looks wrong`. Under `micromanagement`, add `Subagents: allowed` to `workflow.md` or be asked before each review.

- Ticket header lines `Tier`, `Contained`, `Review`, `Reviewed`.
- `state.mts --can-deliver <ID>` checks them before a commit or pull request, and refuses code changed after a `self` or subagent review (`--can-close` for a committed ticket). It checks the form, not the truth.
- `review-code`: no inline fallback; only the user waives. 3 reviewers for a contained `full` ticket, else 5; error paths attacked first; one reviewer reads the fixes.
- `test-plan`: code that branches, calculates or checks input is never tier `check`.
- `implement-ticket` self review reads new files; `implement-spec` pushes after review; `setup-repo` records subagent consent and suggests branch and commit templates; `review-pr` adds `Review`.

## [2.3.0] - 2026-11-14

Cheaper and unblocked. No breaking change.

- `state.mts` (new): config, epics, tickets, open points and next command in one call.
- Shorter `setup-repo` and `implement-ticket`; one commit carries code and closed ticket; tier `light` reviews itself, `full` runs `review-code`.
- Planning: about 12 requirements make one epic; an open point holds back only its requirement; two-way planning for large epics only.
- `review-code`: Impact and Adversary only when something reads the changed data.
- `unslop`, `technical-writing` (new).

## [2.2.0] - 2026-10-29

One notes file, no server, two modes.

**Breaking:** `memo-post`, `memo-callback`, `help` removed. Export old memory with the previous version (`node mcp/memo/cli.ts export`) into `.work/notes.md`. Repos without `Mode` run as `micromanagement` until `/dev:setup-repo`.

- `Mode`: `micromanagement` prints commands and asks; `empowerment` decides, logs `ASK:`, runs them.
- `implement-ticket` loops over `epic <slug>` or `all` under `empowerment`.
- Notes live in `.work/notes.md`, with ids.

## [2.1.1] - 2026-10-28

Stricter proof and review, shorter instructions.

- `explore-how`, `design-types` (new).
- `review-code`: Adversary axis, reproducible breakages only.
- Proofs and tests count only once seen to fail.
- Long skills split into files read on demand.
- Fixes: memory survives a renamed clone; better ticket lint.

## [2.0.1] - 2026-10-27

- Fewer stops; big epics planned forward and backward; tickets sharing files run one at a time.

## [2.0.0] - 2026-10-27

**Breaking:** review output and ticket result format. Proof on the real artifact; effort follows risk.

- `review-impact`, `explore-why`, `test-benchmark`, `setup-verify` (new).
- `test-plan` proof levels and verdict.

## [0.2.0] - 2026-10-14

- `review-learn`, `plan-ticket-change` (new); `review-code` reviews uncommitted work; `ask` renamed `help`.

## [0.1.0]

First release: 30 skills, a local memory server, the `.work` layout.

[0.2.0]: https://github.com/nhhthong/skills/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/nhhthong/skills/releases/tag/v0.1.0
