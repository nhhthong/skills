# One PR per ticket

Read this in Step 8 under `Delivery: pr` with a PR size cap. Run it once every ticket has passed `--can-deliver` on the integration branch. Under `micromanagement`, write the commands to `.work/handoff/ticket-prs.sh` and print its path instead of running them.

1. **Nothing left behind:** `git branch --no-merged <integration-branch>` lists no ticket branch.
2. **Under `Storage: in-repo`, put each ticket's record on its own branch.** The reviewed records are only on the integration branch; without this step the ticket goes back to `ready` once its PR is merged. Set `**Status:** in-review`, commit `.work/` on the integration branch, then in the worktree of each ticket, check out its records **and those of every ticket of an earlier wave** (its branch holds older copies of these, which would conflict):

   ```bash
   git checkout <integration-branch> -- .work/tickets/<epic>/<ticket file> .work/reviews/<ID>.md
   git commit -m "<commit title for the ticket record>"
   ```

   Leave out the review file for a ticket with no subagent review. `.work/notes.md`, `.work/spec-index.md` and `.work/plans/epic-run.md` are shared by all tickets: check them out only on the branch of the last PR in the order below, so the PRs do not conflict.
3. **Order:** blockers first, in the order of the waves. A branch of a later wave was cut from the integration branch, so it also holds the commits of the earlier waves.
4. **Base and size:** open every PR against the target branch. Compare a later-wave ticket with the size cap by its own diff only: `git diff <integration commit it was cut from>..<ticket-branch>`. Write `Stacked on: <PR of each blocker>. Merge those first.` at the top of its body.
5. **Merging:** the stack stays readable only with merge commits. When the repo squashes, say so and open the PRs of a wave only after the PRs of the wave before are merged, each branch first brought up to date with the target branch.
