# Core Test Kinds

Read only the sections for the kinds chosen in [choosing.md](choosing.md).

## unit

One class or function through its public signature.
- The happy path with a value from the spec; each boundary the spec names (min, max, max+1, empty, zero); each error the spec lists, asserting the error type or code.
- No database, network, clock or randomness; inject them.

## integration

Several real components together: service, repository and a real store (a container or temp file, not a mock).
- Write then read back through the public seam; the transaction rolls back on failure and leaves no partial write; a constraint the schema enforces (unique, foreign key, not null) surfaces as the domain error the spec expects.
- Each test owns its data: a fresh schema, temp directory, or a transaction rolled back after it.

## api

The endpoint as a client sees it.
- Status, body shape and every field the spec lists; each validation error with its status and message; pagination, filtering and sorting at the limits the spec states.
- Auth outcomes here are status checks only; attacks belong to `security`.

## e2e

A whole flow from the spec's key flows, through the real UI or public API.
- The flow completes; the one failure in the middle that the spec cares about most (e.g. a declined payment) leaves the system in the state the spec says.

## cli

The command as a user or script invokes it (spawned process or entry point with real args/env).
- Exit codes (0 on success, non-zero on usage or runtime error), stdout vs stderr separation, flags, stdin handling, and machine-readable output (`--json`) when specified.
- Run in an isolated working directory; never mutate the user's home or repo state.

## ui

Visible state and user interactions through rendered controls (accessible roles, labels, text — never internal component state or CSS classes).
- Key user states: initial, loading, empty, validation/error, and post-action update.
- For full browser flows on the running app, prefer the project's `verify-<app>` skill (from `setup-verify`) when present.

## regression

One test per fixed bug, reproducing the bug through a public seam. See it fail before the fix and pass after. Keep it forever.

## smoke

The small fixed suite that says the build is alive: it starts, the health route answers, one read and one write succeed. It lives with the first ticket (the skeleton), and later tickets assume it passes.
