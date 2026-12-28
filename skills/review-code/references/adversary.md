# Adversary Axis

The Adversary axis tries to break the change and keeps **only** what a real run proves. Impact asks what the change reaches; Adversary asks what input, timing, failure, or attack breaks it.

## Lenses (5)

Spawn **1** adversary (`Contained: yes`, `Tier: full`) or **2** adversaries (`Contained: no`, `Tier: full`), each assigned one distinct lens most likely to break the diff:

- **Timing**: concurrency, retries, ordering, crash halfway, running twice.
- **Data**: what leaves the process (response, column, message, file) read by an old or new reader.
- **Inputs**: empty, huge, malformed, unicode, negative, duplicate, and limit boundaries.
- **Failure**: dependency timeout/error, partial write, rollback path. For every error, timeout, and early-exit branch, verify returned data still passes success-path filters (permissions, tenant, limits) and user messages stay true on partial success.
- **Security**: auth/authz bypass, IDOR/cross-tenant access, injection (SQL, shell, template, XSS, path traversal), secret/PII leakage in logs/errors, SSRF, and supply-chain/dependency tampering.

**Priority:** Put **Failure** first when the diff adds, edits, or reuses a fallback, `catch`, timeout, early exit, error message, or multi-step save. Put **Security** first when the diff touches auth, permissions, crypto, secrets, or untrusted external input. A fault older than the diff inside a branch the diff edits is in scope.

## Models

Use the `Models:` `adversary` entries from `workflow.md`. If none are configured, assign role-based defaults: adversary 1 on **`strong`**, adversary 2 on **`fast`** (a single adversary takes **`strong`**). Report which model role found each finding.

## Strict Sandbox Prohibition

Adversaries MUST NEVER:
- Read `.env` files, credential stores, or host secrets.
- Connect to live, staging, or production databases.
- Call external network APIs, webhooks, or third-party services.

Use local fixtures, mocks, in-memory/temp databases, or loopback stubs only.

## Execution & Language Rules

- **Hands off tracked files in the main working tree.** Never edit tracked files in place.
- **Every finding comes with a script that can be run again.** Save it as `.work/proof/adversary-<lens>/<n>/repro.sh`, called as `bash repro.sh <snapshot tree id>` from the repo root. The Judge, and the recheck after a fix, run that file and nothing else, so it may not depend on a folder you removed.
- **Code that runs from source (Python, Ruby, Shell, plain JS or TS scripts):** the script imports or calls the real code in place.
- **Code that needs its project to build (Go, Rust, Java, TypeScript projects with a build or test runner):** do not force uncompilable standalone files in `.work/proof/`. Save the test you add beside the script, and let the script build a throwaway worktree of the reviewed snapshot each time it runs:

  ```bash
  set -euo pipefail
  here="$(cd "$(dirname "$0")" && pwd)"
  tmp="$(mktemp -d)"
  trap 'git worktree remove --force "$tmp/wt" 2>/dev/null || true; rm -rf "$tmp"' EXIT
  commit="$(git -c user.name=adversary -c user.email=adversary@localhost commit-tree "$1" -p HEAD -m repro)"
  git worktree add --quiet --detach "$tmp/wt" "$commit"
  cp "$here/break_test.go" "$tmp/wt/internal/orders/"
  (cd "$tmp/wt" && go test -race ./internal/orders -run TestBreak)
  ```

  Install dependencies in the script when the build needs them. Run the saved script once more before you report: its output is the finding's output.
- **Multi-run for Timing races:** For concurrency/timing findings, run the repro multiple times (e.g., 5–20 iterations or with a race detector such as `go test -race`) and report the exact failure rate (`k/N runs failed`).

## Brief

Give each adversary `DiffCmd`, untracked file list, ticket goal and acceptance criteria, its assigned lens, and:

> Break this change under your assigned lens. Every finding needs three things: the `repro.sh` command you ran, its decisive output, and the output the goal requires instead. Leave out anything you did not run: style, naming, or "this could fail if". Return each finding as: lens, model role, command, actual output (decisive lines, plus `k/N` rate for Timing), expected output, and `file:line` of the cause. "No breakage found" with the commands you tried is a valid report.

Verification and sorting are performed by the independent Judge subagent ([judge.md](judge.md)).

Adapted from pstack (Lauren Tan, MIT): `interrogate`.
