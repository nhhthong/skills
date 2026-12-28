# Changelog

Built on [Matt Pocock's skills](https://github.com/mattpocock/skills); v2 ideas from [Lauren Tan's pstack](https://github.com/cursor/plugins/tree/main/pstack). [Semantic Versioning](https://semver.org/).

## [3.0.0] - 2026-12-28

Leaner skills, hardened gates, host-agnostic harnesses, and empirical plan falsification.

**Breaking / Upgrading from 2.5.0:**
- **37 → 31 skills** (`27 → 22` auto-invoked): merged `clarify-grill-docs` → `clarify-grill`, `explore-research` → `explore-decide`, `plan-ticket-change` → `plan-tickets`, `review-impact` → `review-code`, `session-handoff` → `session-progress`, `unslop` → `technical-writing`; retired `clarify-explain` and `setup-need-install` (too prescriptive).
- **Renamed:** `implement-spec` → `implement-epic` (also absorbs `epic`/`all` loops), `design-improve` → `design-deepen`, `review-learn` → `docs-walkthrough`.
- **Added:** `plan-challenge` (empirical pre-implementation plan falsification) and `perf-hillclimb` (frozen-harness metric optimization loop).
- **Moved scripts:** `skills/session-progress/scripts/state.mts`, `skills/plan-tickets/scripts/check-tickets.mts`, `skills/wizard/scripts/template.mts`.
- **Migration script:** from the root of your repo run `node <skills>/setup-repo/scripts/migrate-v3.mts` (dry run by default, `--apply` to write) to upgrade `v2.x` `.work/` configs, tickets, snapshot refs, and `.gitignore`. It writes nothing while a reviewed ticket is undelivered, because the edits would make its review out of date, unless you add `--accept-stale-reviews`. It never sets `Mode`. It also updates skill names in `docs/agents/*.md`, and lists renamed or retired skills that are still installed.
- **New `Review:` form:** `by user: <their words>` records that the user reviewed the ticket. A `typed` ticket closes only once it is replaced by that, a waiver, or a review.
- **Stricter gate:** `Verdict:` is `VERIFIED` alone, read above the first `###` in `## Result`; `.work/reviews/<ID>.md` must name the reviewed snapshot; `--review-plan` refuses a `Base:` that is not a commit.

**Highlights:**
- **Uniform layered layout:** every multi-file skill uses `playbooks/`, `references/`, and `scripts/` with `SKILL.md` hubs capped under 85 lines / 6.5 KB (cutting active full-ticket lead context by ~50–64%).
- **Host-agnostic skills:** removed `dev:` hardcoding across all skills; host differences live in `setup-repo/references/harness/`. Every file a skill needs sits inside a skill folder, so `npx skills add` installs work.
- **Hardened delivery & flow gates:** fence-aware header/section parsing, colon-in-parens fix, GC-proof `refs/work/snapshots/<ID>` pinning, `02b-` split numbering, `--next <ID>` and `--review-plan <ID>` commands (requiring explicit `Base:`, lockfile `--stat` summary, and noise-shielded sensitive-path warnings), fail-closed `Review: self` mode check, `.work/reviews/<ID>.md` artifact verification, and independent Judge subagent + `Security` lens in `review-code`.
- **Distilled from `pstack`:** `runtime-forensics` & `trace-forensics` (SQLite-first) in `debug-diagnose`, `formal-verify` in `setup-verify`, `reframe`/`sharpen` in `clarify-grill`, `recall` in `session-progress`, `eval.md` in `agent-docs`, and `worktree-audit.sh` in `implement-epic`.

## [2.5.0] - 2026-12-24

The gate runs the proof instead of believing it.

**Upgrading:** a ticket in progress needs its `Proof:` command alone in backticks, and a `Tier recheck:` line at tier `check` or `light`.

- `state.mts --can-deliver <ID>` reruns the `Proof:` command and refuses when it fails; `Proof: by hand: ...` when no command can show it.
- `implement-ticket`, `implement-spec`: tiers `check` and `light` are checked again on the real diff. Only the user lowers a tier.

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
