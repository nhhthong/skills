# App Verification Skill (`verify-<app>`)

Create a project skill that an agent reads cold, mid-ticket, to prove a change on the running app (proof level 5 in `test-plan`).

## Steps

1. **Read the repo, not the user.** Answer from the code; ask only what you cannot observe. Each answer names its source file or the question for the user:
   - **Surface**: what a user touches (web UI, CLI, API, desktop, mobile). Pick the main one; note the others.
   - **Run**: the repo's start command (`package.json`, `Makefile`, `README`), ports, env vars, seed data, and login.
   - **Drive**: a harness the repo already has (Playwright/Cypress specs, HTTP clients, CLI fixtures) before a generic one (browser for web, PTY/`tmux` for CLI, HTTP for services).
   - **Observe**: what can be captured (screenshots, terminal transcripts, response bodies, logs, exit codes, DB rows).
   - **Isolate**: whether two instances can run side by side (ports, data dirs). If not, the skill states this and refuses to drive an instance it did not start.

   If the checkout does not build or start as-is, fix that first or report the exact failure; never write a skill against a broken base.

2. **Write `SKILL.md`** in the detected project skills directory (`.agents/skills/verify-<app>/` or `.claude/skills/verify-<app>/`). Include `name: verify-<app>` and a description naming the app, surface, and trigger, plus these sections with zero placeholders:
   - **Launch**: command, readiness signal proving the app is usable (not merely listening), and stop command. Reaches a usable state from an empty data directory (migrations + seed data included). For a short-lived CLI, Launch means a fresh isolated session per drive.
   - **Doctor**: one read-only check that the running instance is worth driving (process up, right build, port owned by this run, login valid).
   - **Drive**: harness recipe with real selectors, routes, or commands. Prefer stable handles (labels, `data-` attributes, route paths, prompt strings) over coordinates.
   - **Evidence**: what to capture and where it goes (e.g. `.work/proof/`). Drive the real user path, not test-only endpoints; capture action, resulting state, and side effects (files, rows, messages); mock only at existing production boundaries. If using dry-run/test mode, verify what it actually skips rather than trusting its name.
   - **Cleanup**: stop only what this run started, never by blanket process name. Evidence must survive cleanup at its named path.
   - **Helpers**: every shipped script is executable and its invocation is documented in `SKILL.md`. A helper the reader must reverse-engineer is not a helper.

3. **Seed the feature map.** Create `features/` beside `SKILL.md`: a `README.md` index plus 3–5 user-facing feature files discovered from routes, commands, menus, or docs. Each file has four sections: `Sub-features`, `How to get to it`, `Driving it`, `Gotchas`. If seed data lacks what a journey needs, report the failure and document the reason in `Gotchas` — never weaken a journey to make it pass. Each feature file must name an end state proving the feature works.

4. **Prove the skill.** Run its instructions end to end once: launch, doctor, drive one mapped feature, capture evidence, clean up, and confirm the evidence still exists. Fix failures and clean up after every failed attempt. If proved in a stand-in environment (container instead of fresh machine, local stack instead of remote), list every setup step the stand-in performed that the real target will not.

Reply with the skill's path, the feature driven in step 4, and where its evidence is stored.

Adapted from pstack (Lauren Tan, MIT): `create-verification-skill`.
