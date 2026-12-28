# Refresh App Verification Skill

The upkeep pass for an existing `verify-<app>` skill. Feature maps go stale as the app changes, so this pass checks every feature from source and drives every feature live, not only recently touched ones.

## Outcome

End with exactly one outcome:

- **clean**: every feature got source and live coverage, and nothing needed fixing.
- **changed**: proven corrections to the skill, its feature map, or its helpers.
- **blocked**: coverage could not finish, or a proven fix could not be applied safely (state the exact blocker).

## Edit scope

Edit only the verify skill's own folder (`SKILL.md`, `features/`, and its helper scripts). Never edit product code here. When the app diverges from the map, classify it honestly: wrong map (fix the map) vs app regression (report it; never rewrite the map to hide a regression).

## Pass

1. **Find the target.** Locate the project skill with Launch and Drive sections and a `features/` folder (`.agents/skills/verify-*/` or `.claude/skills/verify-*/`). Multiple: ask which. None: stop and suggest running `setup-verify` without `refresh`.
2. **Index.** Read `features/README.md` and list files in `features/`. Fix missing, extra, duplicate, and dead entries.
3. **Source wave.** Check `Subagents` in `docs/agents/workflow.md` or `.work/config.md`:
   - If `Subagents: ask first`, ask once before spawning subagents; if declined, audit each feature file sequentially yourself.
   - Otherwise, spawn one read-only subagent per feature file (in one batch), using the `explore` role from `Models` (mapped per `setup-repo/references/harness/`). Each subagent explains how the feature works from source, flags likely drift with `file:line`, and returns one live verification recipe. Subagents never drive the app and never edit files.
4. **Reconcile.** Ensure every feature file has a summary. Merge recipes sharing an app state. Spot-check cited drift. Inspect commits since the skill last changed for unmapped user-facing features (cite source paths before calling one missing).
5. **Live pass** (required even when source looks clean). Drive every feature at least once yourself, following the skill's launch model (long-lived instance vs fresh CLI session per drive), holding three rules:
   - **Doctor first**: run Doctor before the first drive, on each fresh session, and after any failed/surprising drive. If Doctor cannot see a stuck state, reset or relaunch.
   - **Evidence survives**: confirm captured evidence still exists at its named path after every cleanup.
   - **Nothing outlives its drive**: clean up everything a failed drive started; on a shared instance, clean only residue.

   A Doctor failure caused by the skill itself is drift: fix and retry once before declaring `blocked`. Mark an unreachable feature `verified-unreachable` only with its required prerequisite (login, entitlement, OS, external state) and the route attempted; an undocumented prerequisite is drift.
6. **Triage** each issue:
   - **Map drift** (wrong/missing description): fix the map.
   - **Harness gap** (app works, harness cannot drive it): fix the helper under the Helpers rule in [app-verify.md](app-verify.md) and re-drive live before keeping.
   - **Product gap** (broken behavior): report it, change nothing.
7. **Close.** Tear down after the last drive. Re-read every changed file. Report the outcome, features driven, `verified-unreachable` items with prerequisites, drift fixed, and product gaps found.

Adapted from pstack (Lauren Tan, MIT): `maintain-verification-skill`.
