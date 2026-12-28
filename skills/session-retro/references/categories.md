# Retrospective Categories

Scan the session transcript and repo state across these 9 categories. Every candidate should name concrete evidence from the session.

## 1. Navigation

How easy was it for the agent to find the right files? Are there hidden dependencies between files? Would a **navigation pointer** make it easier?
*Use when:* the session spent excessive time locating a file or concept.

## 2. Automated checks

Could an automated check (lint, typecheck, test, filesystem linter) have caught the agent's mistake?
- Read the repo's existing check commands first (`package.json` / build-tool scripts, CI workflows) so an unwired or silently broken check is the finding, not a reinvention.
- A repo with no **guardrail** (no pre-commit hook and no CI job running lint/typecheck/tests) is itself a finding.
- **Ratchet CI checks (legacy repos):** when enabling a new lint or check on an older codebase would surface hundreds of pre-existing issues, baseline existing violations and ratchet CI so *new* violations fail the build without requiring a big-bang cleanup.
- **Line-level expiring exceptions:** never add blanket rule disables; require a line-level exception carrying `(reason, expiry, human approval)` so temporary waivers get removed.
- **Vacuous / brittle test purge:** flag tests that only assert mock wiring, test tautologies, or break on behaviour-preserving refactors; propose deleting them or rewriting them against the module's interface.
*Use when:* an automated check could have caught the error, tests proved vacuous/brittle, or no guardrail exists.

## 3. Coding standards

Should the **reviewer agent** gain a new rule, or have an existing rule clarified or deleted?
- Classify first: a **mechanical** violation (fixed syntactic pattern, banned API, import shape, file-location rule) gets a deterministic check (linter rule, pre-commit hook, or CI job)—default to building the check over writing prose.
- Reserve `CODING_STANDARDS.md` for genuine **judgement calls** (cross-file consistency, surrounding style) that no guardrail can substitute for.
*Use when:* the reviewer agent missed a mistake or enforced a noisy rule.

## 4. Global AGENTS.md

Are there steering instructions in `AGENTS.md` / `CLAUDE.md` (repo or global scope) that belong in `CODING_STANDARDS.md`, `docs/agents/rules.md`, or automated checks instead?
*Use when:* `AGENTS.md` / `CLAUDE.md` is bloated beyond lean navigation pointers.

## 5. Tool economy

Did the agent make expensive tool calls that could be streamlined? Is any custom CLI or MCP tool token-inefficient?
*Use when:* the session burned tokens on repetitive or bulky tool output.

## 6. No-ops

Look for instructions in steering files that did not change agent behaviour (ignored, redundant with defaults, or obsolete).
*Use when:* steering files are large and unwieldy.

## 7. Information access

Look for opportunities to give the agent direct access to facts it lacked (teeing dev server logs, read-only access to third-party services, better error output).
*Use when:* a crucial piece of information was unreachable to the agent.

## 8. Skill routing

Did a skill exist for the job but never activate, or activate when it did not fit? The fix is tuning that skill's `description` (`tune description: <path>`), not creating a duplicate skill. Also flag context the user had to paste that the agent could have fetched with an available tool.
*Use when:* the user had to name a skill manually or paste retrievable context.

## 9. Notes

Did the session lose time to something an earlier session already learned? Check `.work/notes.md` and `docs/agents/workflow.md`: a missing note about module location or convention, an `I-n` issue with no `(confirmed)` fix, or a delivery rule the agent got wrong.
*Use when:* the agent re-discovered a known fact or repeated a failed attempt.

Adapted in part from pstack (Lauren Tan, MIT): `correct`, `reflect`.
