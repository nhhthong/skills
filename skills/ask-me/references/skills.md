# Skill catalog

One line per skill: what it does and when to use it. `type` means the user invokes it explicitly; `auto` means the agent can invoke it when it fits (the user can invoke it too). This is the single catalog read by `ask-me` and verified by `scripts/check-skills.mts`.

## setup
- `setup-repo` (type): configure storage, delivery, mode, tracker, and domain docs once per repo.
- `setup-tools` (type): check installed helper tools and recommend which ones to add for this project.
- `setup-verify` (type): generate a project skill that drives the real app and captures verification evidence.

## clarify
- `clarify-grill` (auto): interview relentlessly to resolve design decisions, updating domain docs as needed.
- `clarify-domain` (auto): sharpen codebase terminology against `GLOSSARY.md` and record decisions or ADRs.
- `clarify-ask` (type): turn a decision you cannot answer alone into a concise questionnaire for someone else.

## explore
- `explore-decide` (auto): research a technical choice against primary sources and recommend one option.
- `explore-how` (auto): explain how a part of the codebase works: flow, pieces, locations, and traps.
- `explore-why` (auto): trace why existing code is shaped the way it is from history, PRs, tickets, and notes.
- `explore-prototype` (type): build a throwaway prototype to test a state model, API, or UI idea.

## plan
- `plan-spec` (type): turn a source doc, roadmap, or conversation into an indexed spec of requirement codes.
- `plan-challenge` (type): stress-test a spec or plan for gaps, edge cases, and hidden assumptions before ticketing.
- `plan-tickets` (auto): break a spec or plan into epics and tracer-bullet tickets with blocking edges.

## implement
- `implement-ticket` (auto): take one ticket from orientation to verified delivery; resumes unfinished work.
- `implement-epic` (type): implement an epic's ready tickets in sequence or parallel with subagents.

## test & perf
- `test-plan` (auto): choose the minimum proof a ticket needs before writing code.
- `test-tdd` (auto): build features or fixes test-first in red-green slices.
- `test-benchmark` (type): vet a performance measurement before reporting or acting on it.
- `perf-hillclimb` (type): run an iterative measure-change-verify optimization loop against a benchmark.

## debug
- `debug-diagnose` (auto): build a failing reproduction loop, isolate the root cause, and fix hard bugs or regressions.

## review
- `review-code` (auto): review a diff across Standards, Spec, Impact, and Adversary axes before committing.
- `review-pr` (auto): write a concise pull request body with visual summary, evidence, and merge risk.

## design
- `design-deepen` (type): scan the codebase for shallow or tangled modules to deepen and report options.
- `design-modules` (type): shared vocabulary for designing deep modules, seams, and testable boundaries.
- `design-types` (auto): TypeScript type discipline (parse at boundaries, branded IDs, exhaustive switches).

## session
- `session-progress` (type): report where epics and tickets stand, what is blocked, and what to do next.
- `session-retro` (type): run a post-session retrospective and propose concrete agent-setup improvements.

## docs & utils
- `technical-writing` (auto): write or polish human-facing docs, strip AI tells, or re-pitch unclear prose.
- `docs-walkthrough` (type): write a five-minute walkthrough with Mermaid diagrams for a finished ticket or epic.
- `agent-docs` (type): write or tighten documents agents read (`SKILL.md`, `AGENTS.md`, `CLAUDE.md`).
- `wizard` (type): generate an interactive Node script walking a human through manual setup or cutover steps.
- `ask-me` (type): diagnose your situation and recommend which skill(s) to run and in what order.
