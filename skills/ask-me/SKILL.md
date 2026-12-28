---
name: ask-me
description: Say what you want to do; get the right skill(s) to run and in what order.
argument-hint: "What you want to do, in your own words"
disable-model-invocation: true
---

# Ask me

Pick 1 to 3 skills for the user's situation from [references/skills.md](references/skills.md). Do not execute `type` skills from here; return the host-agnostic skill names to run (see `docs/harness/` if the user asks for host-specific slash syntax).

## Steps

1. **Inspect repo state briefly.** Check `.work/workflow.md`, `.work/spec-index.md`, `.work/tickets/`, and `git status` before asking anything. Only ask one clarifying question if a real unknown changes the recommendation.
2. **Choose 1 to 3 skills in order.** Prefer `type` skills as entry points. Name an `auto` skill only when it is the direct answer (such as `debug-diagnose` for a bug) and note that it triggers automatically.
3. **Reply concisely** with the skill names and one short reason per line:

```text
setup-repo       once per repo to configure storage, mode, and tracker
clarify-grill    settle open design decisions before writing a spec
```

## Symptom to skill

| Situation | Recommended skill(s) |
|---|---|
| New repo or first session | `setup-repo` -> `setup-tools` |
| Idea or roadmap, no settled design | `clarify-grill` -> `plan-spec` -> `plan-tickets` |
| Need a second opinion on a spec before coding | `plan-challenge` |
| Question only another person can answer | `clarify-ask` |
| Single ticket ready (or resuming unfinished work) | `implement-ticket` |
| Whole epic of independent tickets ready | `implement-epic` |
| Back after a break; need status | `session-progress` -> `implement-ticket` |
| Bug you cannot explain | `debug-diagnose` (auto) |
| Speedup/slowdown claim or optimization loop | `test-benchmark` or `perf-hillclimb` |
| Unfamiliar code ("how does X work" / "why is this here") | `explore-how` (auto) / `explore-why` (auto) |
| Tangled modules needing deeper interfaces | `design-deepen` |
| Before committing or opening a PR | `review-code` (auto) -> `review-pr` (auto) |
| Explain finished work to teammates | `docs-walkthrough` |
| Manual setup, secrets, or cutover steps | `wizard` |
| Unclear agent reply or human-facing doc polish | `technical-writing` (auto) |
| App needs an automated E2E verification skill | `setup-verify` |
| End of session; improve agent setup | `session-retro` |

If nothing fits, say so and name the closest skill. If the user asks whether to do something at all, give honest judgment first; "no" is a valid answer.
