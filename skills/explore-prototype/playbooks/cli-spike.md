# CLI Spike Prototype

A lightweight, throwaway script to answer a concrete technical question by running real code against a library, API, query, parser, or runtime behavior.

If the question is about business state transitions a non-developer should click through, use [logic.md](logic.md). If it's about visual layout, use [ui.md](ui.md).

## When this is the right shape

- "Does this library actually accept this input shape or throw?"
- "What does this third-party API / CLI / SQL query return on edge case X?"
- "Can our current Node/Python/Go toolchain run this pattern without extra dependencies?"

## Process

1. **State the hypothesis in one line** at the top of the script (e.g. `// Hypothesis: zod v4 parses bigint strings via z.coerce.bigint()`).
2. **Write the smallest runnable script** under `.work/proof/<slug>.<ext>` (when `.work/` exists; otherwise a clearly named scratch file like `prototype-<slug>.<ext>` outside `src/`). Use the repo's existing runtime (`node`, `python3`, `go run`, etc.) with zero new dependencies unless the dependency itself is under test.
3. **Run it and keep the output.** Execute the script and capture the exact stdout/stderr and exit code as evidence.
4. **Capture the verdict.** Report the answer and command output to the caller (or record a `D-n` / `N-` line in `.work/notes.md` if `.work/` exists, per [SKILL.md](../SKILL.md)). Remove any scratch file placed outside `.work/proof/` before finishing so it never leaks into `main`.

## Anti-patterns

- **Don't turn a spike into a test suite.** One small script that prints the answer is enough.
- **Don't mutate production data or shared environments.** Use in-memory inputs, local fixtures, or read-only endpoints.
- **Don't keep uncleaned scratch scripts in tracked folders.** `.work/proof/` is the home for spikes; clean up anything created outside it.
