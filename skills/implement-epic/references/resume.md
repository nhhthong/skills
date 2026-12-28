# Resume an epic run

Read this when `.work/plans/epic-run.md` exists without a `Finished:` line: after an interruption, or when the user has run the merge script of a wave (`micromanagement`).

1. Read the scope, target branch, integration branch, base SHA, wave number, `Merged in epic:` and `Waiting for merge:` from `epic-run.md`. A different scope was asked for: say an epic is unfinished and ask which one to work on.
2. Check out the recorded integration branch in the main checkout: `git switch <integration-branch>`. Never create it again. The branch is gone: tell the user and stop.
3. For every ticket under `Waiting for merge:`, and every ticket in scope that is `in-progress` with a branch, look at what git says, not at what the file says:
   - `git merge-base --is-ancestor <ticket-branch> <integration-branch>` succeeds **and** `git rev-list --count <base-SHA>..<ticket-branch>` is above 0: it is merged. Move it to `Merged in epic:` and set `**Status:** in-review`.
   - Its worktree has uncommitted files, or the branch has commits that are not merged: the merge script did not run, or stopped halfway. Name the ticket, print the script path again (or finish the merge under `empowerment`), and stop.
   - Neither commits nor changes: the ticket has not been built. It goes back into the wave.
4. After a merge you did not run yourself, run the full tests on the integration branch. A red run goes to a fresh implementer before the next wave.
5. Go on with Step 4 of [SKILL.md](../SKILL.md) for the next wave: a blocker listed in `Merged in epic:` counts as met. Nothing left to build: go to Step 7, or to Step 8 when every ticket has its `Review:` line.
