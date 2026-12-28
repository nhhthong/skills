# Steps 6–7: Deliver and Close

Shared by `implement-ticket` and `implement-epic`.

## 1. Fill `## Result`

Write these labeled lines in `## Result` before running the delivery gate (copy outputs from runs you read; omit commit hash since `git log --grep '<ID>'` finds it):

```text
Goal: <one line>. <what changed>
Proof: `<command>` -> <deciding output>
Able to fail: <how the proof was seen red; omit for tier check>
Tier recheck: <tier> holds: <what the diff touches; omit for tier full>
Verdict: <VERIFIED, NOT VERIFIED or INCONCLUSIVE, alone on the line>
Findings: <n> act on, <n> fixed, <n> kept
- Kept: <finding>: <reason it stays>
Applied: <playbooks/references read and skills called; skip: <step>: <reason>>
```

`Findings:` is for subagent reviews. The gate reads these lines above the first `###` heading and outside code fences; paste worker or review reports below a `###`. Add as needed: pre-existing failures, `ASK:` lines, `D-n` ids, fixed-finding outcomes, follow-ups.

## 2. Pass the delivery gate

Before any commit, push, PR, printed delivery command, or setting `Status:` to `in-review` or `done`, run (allow 10 min timeout for slow suites; add `--branch <branch>` in `implement-epic`):

```bash
node <skills>/session-progress/scripts/state.mts --can-deliver <ID>
```

It must print `yes` (empty output is a refusal). It verifies `Review`, snapshot freshness, every step's required record, and reruns the `Proof:` command from repo root (skipping `Proof: by hand:`).

- A `Warning:` line after `yes` names auth, money, data or similar paths under tier `check` or `light`: answer the tier recheck again before you deliver.
- On `NO`, fix the named step or failure and re-run. Never edit a line just to pass.
- Code changed since review: re-review per [review-self.md](review-self.md) or `review-code`.
- `is on <branch>, not on <branch>`: check out the named branch in the checkout holding `.work/`.
- `the proof, rerun now, failed`: fix the cause and update `## Result` (a changed test counts as changed code).

## 3. Update records and deliver

- Append `(confirmed)` for any `F-n` fix in `.work/notes.md` confirmed by this ticket.
- In `.work/spec-index.md` (if present): add `<ID>` and a <=10-word gist to the epic's line in `## Epics`, and mark any `Infrastructure` row built.
- Target status: `done` under `empowerment` + `Delivery: commit`; `in-review` in all other cases.
- **Commit ordering by `Storage`:**
  - **`Storage: in-repo`:** set `**Status:**` first, then stage explicit files from `git status` including `.work/` (never `.work/proof/` or `git add -A`) in one commit.
  - **`Storage: private`:** commit the code **before** setting `**Status:** done` (or `in-review`), so a failed commit never leaves a ticket marked done.
- **Execution (`workflow.md`):**
  - Under `micromanagement`: print the commit message (`Commit title` / `Commit body` templates) and git/PR commands; do not run `git commit` or `git push` unless explicitly requested in this session.
  - Under `empowerment`: run `git commit` and `git push` (never `--force`), respecting `Always pause` (pause before direct commit/push to a protected default branch).
  - **Multi-unit work:** one commit per unit in the order of [sequence.md](sequence.md).
  - **`Delivery: pr`:** check the diff against the PR size cap first (if over, split via `plan-tickets split <ID>`). Push with `git push -u origin <branch>` and open/print the PR with a body from `review-pr` (repo PR template wins).
  - **Tracker ticket:** mirror status on the tracker after delivery (`Tracker and pull request writes` in `workflow.md`).

## 4. Closing (`Step: close`)

Turn an `in-review` ticket whose commit is already committed/merged to `done` once this prints `yes`:

```bash
node <skills>/session-progress/scripts/state.mts --can-close <ID>
```

On `NO` for a `typed` ticket, ask the user whether they reviewed it. They did: write `**Review:** by user: <their words>` and run it again. They did not: print `review-code <ID>` and leave the ticket `in-review`. Never write `by user:` without the user's own message.

Never use `--can-close` for uncommitted work. Once it prints `yes` (which also cleans up the pinned snapshot ref), set `**Status:** done`, `**Step:** close`, and update `.work/spec-index.md` if not yet updated.
