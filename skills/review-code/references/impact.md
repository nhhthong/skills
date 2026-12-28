# Impact Axis (Blast Radius)

Find what a change breaks outside its diff before it ships, and prove the one fact its safety depends on by running real code. Listing callers is not the job; the job is the breakage a search does not show.

A write-up that sounds right proves nothing. Prove the safety fact using the proof levels defined by `test-plan` (Level 1 static → Level 5 end-to-end; "able to fail" required).

## Steps

1. **Read the change.** Run the caller's `DiffCmd` (or `git diff <base> -- . ':(exclude).work'`) and read all untracked files (`git ls-files --others --exclude-standard -- . ':(exclude).work'`). List what the change adds, modifies, and deletes, plus what now behaves differently that the diff does not spell out (defaults, ordering, timing, error paths). Done when you can state the behavioural delta in two lines.
2. **Name the safety fact.** Most risky-looking changes are safe because of one fact (e.g., "this call only drops expired cache entries"). State it in one sentence.
3. **Look where a search stops.** Cover every area and name any search that found nothing:
   - **Libraries called**: pinned lockfile versions and local patches.
   - **Data leaving the process**: route JSON, DB columns, queue messages, file formats, cross-service or cross-language readers.
   - **When code runs**: startup/shutdown, retries, concurrency, caches, the other branch of a feature flag.
   - **Distant callers**: generated code, scripts, migrations, jobs, tests pinning old behaviour.
   - **Notes**: `grep -i` the module name in `.work/notes.md` for prior `I-` and `D-` lines.
   - *Subagent rule*: When invoked standalone on a huge cross-service diff, you may fan out areas; when running as the Impact subagent inside `review-code`, do **not** spawn nested subagents—cover the areas yourself.
4. **Rate each risk.** For every item from step 3, either move it to **Cleared** (with reason) or record it under **Risks** with: how it breaks, `file:line`, `chance` and `cost` (`low|medium|high`), proof level reached, and cheapest check. Never invent a caller or API.
5. **Prove the safety fact (green + deliberate red).** Run the smallest script or test against the real code that fails loudly if the safety fact is false, keeping the decisive output lines. Then break the fact on purpose to verify the proof goes red ("able to fail"):
   - **Never edit tracked files in the main working tree.** Use a temporary `git worktree add --detach /tmp/impact-proof-<id> HEAD` (applying uncommitted changes if needed) or a runnable test harness under `.work/proof/impact/` that compiles/imports the real project, run both green and red checks, and remove the temp worktree (`git worktree remove --force`) when finished.
   - If you cannot get past Level 3, mark the fact **`unproven: <why>`**.

## Blocking & Pause Escalations

- **`unproven` safety fact** or **`Door: one-way`** is **blocking / pause-worthy**: flag it clearly in your reply so the Judge and lead pause for explicit user confirmation before merge.

## Reply Format

Leave out empty sections. Redact secrets.

```markdown
**What it does:** <changed behaviour, including what the diff does not spell out>

**Safe because:** <one-sentence fact>. Level <n>: <command and decisive output, or "unproven: <why>">

**Risks**
- <how it breaks>; `file:line`; chance <low|medium|high>, cost <low|medium|high>; Level <n>; check: <cheapest check>

**Cleared**
- <what was checked>: <why it is fine>

**Before merge:** <cheapest test or repro catching the real bug, with script/test path>

**Door:** <one-way | two-way>. **Blast radius:** <concise phrase>
```

`review-pr` reads `Safe because`, `Door`, `Blast radius`, and `Before merge` from `.work/reviews/<ID>.md`.

Adapted from pstack (Lauren Tan, MIT): `blast-radius`.
