# Choosing Test Kinds

Answer each question against what the ticket's code and spec show. A ticket usually answers yes to several. Read only the reference file and sections for the kinds you chose:
- Core functional kinds (`unit`, `integration`, `api`, `e2e`, `cli`, `ui`, `regression`, `smoke`): [kinds-core.md](kinds-core.md)
- High-risk & structural kinds (`security`, `concurrency`, `idempotency`, `resilience`, `migration`, `contract`, `property/fuzz`, `mutation`): [kinds-risk.md](kinds-risk.md)
- Performance & scale kinds (`perf`, `load`, `stress`): [kinds-scale.md](kinds-scale.md)

Whatever kind reads or writes a real store: it owns its own copy — a fresh schema, container or file, never the one the running app uses. A test that truncates or seeds the app's own database is wrong even when it passes.

| # | Question about the ticket | Yes when you find | Kind | Reference |
|---|---|---|---|---|
| 1 | Does it hold logic of its own? | a branch, calculation, validation or transformation | `unit` | [kinds-core.md](kinds-core.md) |
| 2 | Does it read or write a real store, queue or file? | a repository, query, message publish | `integration` | [kinds-core.md](kinds-core.md) |
| 3 | Does it add or change a route a client calls? | a handler, router entry, resolver | `api` | [kinds-core.md](kinds-core.md) |
| 4 | Does it add or change a CLI command or flags? | subcommands, flags, exit codes, stdin/stdout | `cli` | [kinds-core.md](kinds-core.md) |
| 5 | Does it change visible UI state or interactions? | components, forms, navigation, rendered state | `ui` | [kinds-core.md](kinds-core.md) |
| 6 | Does it complete a flow the spec names end to end? | the spec's key-flow list includes it | `e2e` | [kinds-core.md](kinds-core.md) |
| 7 | Is it a bug fix or a revert? | a bug issue or a note of kind `bug` | `regression` | [kinds-core.md](kinds-core.md) |
| 8 | Is it toolchain or scaffold? | a ticket that sets up the build | `smoke` | [kinds-core.md](kinds-core.md) |
| 9 | Does it cross a trust boundary? | outside input, auth/ownership check, secret | `security` | [kinds-risk.md](kinds-risk.md) |
| 10 | Can two actors change the same record at once? | shared row, counter or file without lock/version | `concurrency` | [kinds-risk.md](kinds-risk.md) |
| 11 | Can the same request arrive twice? | POST/PUT with side effects, queue consumer, webhook | `idempotency` | [kinds-risk.md](kinds-risk.md) |
| 12 | Does the spec say what happens when a dependency fails? | timeout, retry, fallback or circuit rule | `resilience` | [kinds-risk.md](kinds-risk.md) |
| 13 | Does it alter a persisted schema or data format? | DB migration, backfill, wire/file format change | `migration` | [kinds-risk.md](kinds-risk.md) |
| 14 | Does another named service call it, or does it call one? | internal client/SDK, consumed topic | `contract` | [kinds-risk.md](kinds-risk.md) |
| 15 | Does it parse, encode, or enforce an algebraic invariant? | parser, serializer, state machine, pricing/math | `property/fuzz` | [kinds-risk.md](kinds-risk.md) |
| 16 | Does the spec state a latency or throughput number? | p95, requests per second | `perf` | [kinds-scale.md](kinds-scale.md) |
| 17 | Does the spec state an expected load or a limit? | concurrent users, duration, maximum | `load`, `stress` | [kinds-scale.md](kinds-scale.md) |

## A yes that does not earn the kind

- `contract`: the consumer cannot be named (a public API), the other side will not run the contract, or the route only passes requests through. Use `api`.
- `e2e`: the flow is not in the spec's key flows. End-to-end tests are few and slow; cover the pieces with `api` or `ui`.
- `perf`, `load`, `stress`, `resilience`: the spec has no number or behaviour. Write no test; the missing number is an open point. Never invent a threshold or a fallback.

Transactions and isolation are not a kind of their own: rollback and constraints are `integration` cases; two transactions on one row are `concurrency` cases.
