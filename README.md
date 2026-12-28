<div align="center">

<img src="resources/banner.png" alt="Skills for Standard Developer: clarify, challenge, plan, implement, prove, review" width="100%">

<br>

[![Antigravity plugin](https://img.shields.io/badge/Antigravity-plugin-4285F4?logo=google&logoColor=white)](https://antigravity.google/docs/build-plugins/)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?logo=anthropic&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-3.0.0-2F5BFF)](CHANGELOG.md)
[![Skills](https://img.shields.io/badge/skills-32-6A3DF0)](#skills)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A522.18-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)

**From an empty folder, or one ticket in a large codebase, to a delivery you can prove.**

[Quick start](#quick-start) · [Overview](#overview) · [Resume in a new session](#resume-in-a-new-session) · [Skill catalog](#skills) · [Changelog](CHANGELOG.md)

English · [Tiếng Việt](README.vi.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

</div>

---

## Overview

`dev` is an Antigravity, Claude Code, and Codex plugin of 32 small skills: agree on what to build, challenge high-risk plans empirically, cut them into tickets, build each against a proof, review independently, and leave a record the next session can pick up.

- **Proof, not claims.** A ticket is done when a command on the real code prints `VERIFIED`, after it was seen failing.
- **Process sized to risk.** A one-line change runs the existing build; stored data, outside callers, auth, and money get tests per risk, empirical plan falsification (`plan-challenge`), and independent review.
- **Independent review & judge.** Risky tickets are reviewed by parallel subagents + an independent Judge subagent writing `.work/reviews/<ID>.md`, pinned to a GC-proof git snapshot ref.
- **Lean layered skills.** Every skill uses `playbooks/`, `references/`, and `scripts/` with compact `SKILL.md` hubs and host-agnostic harness adapters under [`docs/harness/`](docs/harness/antigravity.md).
- **Your autonomy.** `micromanagement` asks and prints git commands for you; `empowerment` decides, logs each choice as `ASK:`, and commits. Both stop before deleting data, shared migrations, deploys, protected-branch pushes, and customer messages.

## Quick start

### Antigravity & Antigravity CLI (`agy`)

**Native plugin (recommended):**

```bash
agy plugin install https://github.com/nhhthong/skills
agy plugin list
```

Or from a local clone:

```bash
git clone https://github.com/nhhthong/skills.git
agy plugin install ./skills
```

**Via `skills` CLI:**

```bash
npx skills add nhhthong/skills -a antigravity      # current project (.agents/skills/)
npx skills add nhhthong/skills -a antigravity -g   # global (~/.gemini/antigravity/skills/)
```

### Claude Code

```bash
claude plugin marketplace add nhhthong/skills
claude plugin install dev@nhhthong-skills
```

To update, then restart Claude Code:

```bash
claude plugin marketplace update nhhthong-skills
claude plugin update dev@nhhthong-skills
```

### In your project

Invoke skills as `/<name>` in Antigravity, `/dev:<name>` in Claude Code, or `$<name>` in Codex (see [`docs/harness/`](docs/harness/antigravity.md)):

```text
/setup-repo                      once per repo: storage, delivery, tracker, mode
/implement-ticket <ticket text>  take one ticket to a verified commit
/ask-me <what you want to do>    not sure? get the skills to run, in order
```

New idea or spec: `setup-repo` → `clarify-grill` → `plan-spec` → `plan-challenge` → `plan-tickets` → `implement-ticket`. Back after a break: `session-progress`, then `implement-ticket`.

## Resume in a new session

```bash
node skills/session-progress/scripts/state.mts                    # config, git, epics, tickets, open points, next command
node skills/session-progress/scripts/state.mts --ticket T-4       # one ticket, its requirement lines, the notes that bind it
node skills/session-progress/scripts/state.mts --next T-4         # verify finished steps and print current playbook + exit artifacts
node skills/session-progress/scripts/state.mts --review-plan T-4  # pin snapshot ref, compute required review axes and prompt paths
node skills/session-progress/scripts/state.mts --can-deliver T-4  # delivery gate: review, snapshot freshness, flowGaps, and proof rerun
```

## Skills

Invoke with `/<name>` in Antigravity, `/dev:<name>` in Claude Code, or `$<name>` in Codex. **You type** skills run only when called; **agent** skills also start on their own.

<details>
<summary>All 32 skills</summary>

**Setup**: prepare a repo, machine tools, and verification harnesses

- [`setup-repo`](skills/setup-repo/SKILL.md) (you type): Choose storage, delivery, issue tracker, models, and domain docs.
- [`setup-tools`](skills/setup-tools/SKILL.md) (you type): Check installed helper tools and recommend which to add.
- [`setup-verify`](skills/setup-verify/SKILL.md) (you type): Generate an app or formal verification skill; `refresh` updates it.

**Clarify**: agree on what to build

- [`clarify-grill`](skills/clarify-grill/SKILL.md) (agent): Relentless design interview with `reframe`/`sharpen` playbooks and inline glossary/ADR capture.
- [`clarify-domain`](skills/clarify-domain/SKILL.md) (agent): Challenge terms against the glossary and record each term and decision once.
- [`clarify-ask`](skills/clarify-ask/SKILL.md) (you type): Turn an unanswered decision into a questionnaire for someone else.

**Explore**: answer a question before building

- [`explore-decide`](skills/explore-decide/SKILL.md) (agent): Research a technical choice or primary sources and recommend one option.
- [`explore-how`](skills/explore-how/SKILL.md) (agent): Explain how a part of the codebase works: flow, pieces, and traps.
- [`explore-why`](skills/explore-why/SKILL.md) (agent): Explain why code is shaped this way, keeping known facts apart from inference.
- [`explore-prototype`](skills/explore-prototype/SKILL.md) (you type): Build a throwaway logic, UI, or CLI spike prototype.

**Plan**: from source to verified, linted tickets

- [`plan-spec`](skills/plan-spec/SKILL.md) (you type): Build or amend a spec index or full spec; open points stay open.
- [`plan-challenge`](skills/plan-challenge/SKILL.md) (you type): Empirically falsify a high-risk plan before cutting tickets or writing code.
- [`plan-tickets`](skills/plan-tickets/SKILL.md) (agent): Cut epics, slice tracer-bullet tickets, or split/cancel/reopen tickets with linter checks.

**Implement**: build

- [`implement-ticket`](skills/implement-ticket/SKILL.md) (agent): Take one ticket from intake to verified delivery; resumes cleanly.
- [`implement-epic`](skills/implement-epic/SKILL.md) (you type): Run an epic, spec, or `all` tickets via parallel worktrees or sequential fresh subagents.

**Test & Perf**: right-sized proof and optimization

- [`test-plan`](skills/test-plan/SKILL.md) (agent): Choose the minimum proof a ticket needs by risk tier.
- [`test-tdd`](skills/test-tdd/SKILL.md) (agent): Red-green vertical slicing at seams.
- [`test-benchmark`](skills/test-benchmark/SKILL.md) (you type): Vet a performance number before reporting or acting on it.
- [`perf-hillclimb`](skills/perf-hillclimb/SKILL.md) (you type): Iterative frozen-harness metric optimization with keep/revert discipline.

**Debug**: find the root cause of hard bugs

- [`debug-diagnose`](skills/debug-diagnose/SKILL.md) (agent): Red-capable repro loops, live runtime forensics, and SQLite-first trace forensics.

**Review**: independent verification and PR evidence

- [`review-code`](skills/review-code/SKILL.md) (agent): Parallel multi-axis review (Standards, Spec, Impact, Adversary + Security) with an independent Judge.
- [`review-pr`](skills/review-pr/SKILL.md) (agent): Build a PR body with summary visual, real evidence, kept findings, and merge danger.

**Design**: deep modules, clean seams, honest types

- [`design-deepen`](skills/design-deepen/SKILL.md) (you type): Audit a codebase for module deepening opportunities and walk through one.
- [`design-modules`](skills/design-modules/SKILL.md) (you type): Vocabulary, red flags, and design-it-twice patterns for deep modules and seams.
- [`design-types`](skills/design-types/SKILL.md) (agent): TypeScript type discipline; loads on `.ts`/`.tsx` files.

**Session**: status, handoff, recall, retrospective

- [`session-progress`](skills/session-progress/SKILL.md) (you type): Report work status from `state.mts`, write a handoff, or run forensic `recall`.
- [`session-retro`](skills/session-retro/SKILL.md) (you type): Harden the agent's environment with structural fixes, ratchets, and self-pruning rules.

**Docs & Utils**: writing, walkthroughs, navigation, manual procedures

- [`technical-writing`](skills/technical-writing/SKILL.md) (agent): Write clear docs people read with built-in anti-AI-slop editing.
- [`docs-walkthrough`](skills/docs-walkthrough/SKILL.md) (you type): Write a cited walkthrough note with Mermaid diagrams for a finished ticket or epic.
- [`agent-docs`](skills/agent-docs/SKILL.md) (you type): Author and evaluate skills, `AGENTS.md`, and `CLAUDE.md` (with blinded A/B evals).
- [`wizard`](skills/wizard/SKILL.md) (you type): Generate an interactive Node script for steps only a human can do.
- [`ask-me`](skills/ask-me/SKILL.md) (you type): Diagnostic router that inspects repo state and recommends the skills to run.

</details>

## Development

```bash
npm install && npm test   # skill consistency check, then all script & red-team regression tests
```

Node.js 22.18+ is needed only for the ticket linter, the state command, and `npm test`; without it the skills read files directly.

## More

[CHANGELOG](CHANGELOG.md) · [CREDITS](CREDITS.md) · [Harness Adapters](docs/harness/antigravity.md)
