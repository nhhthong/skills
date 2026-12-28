# High-Risk & Structural Test Kinds

Read only the sections for the kinds chosen in [choosing.md](choosing.md).

## security

Everything that crosses a trust boundary (OWASP WSTG categories).
- **Authentication**: no token, an expired token, a token signed with the wrong key, `alg: none` are all rejected.
- **Authorization**: user A reads, edits or deletes user B's resource by changing an id (horizontal); each role against each action it must not do (vertical).
- **Session**: logout and expiry invalidate the token; a fixed session id is not accepted.
- **Input**: injection (SQL, NoSQL, command), path traversal, SSRF in a URL field, an oversized payload, an upload of the wrong type, script in a stored field rendered back; all rejected or escaped.
- **Errors**: no stack trace, query text, secret or personal data in a response body or a log line.
- **Business logic**: a step skipped or replayed (pay twice, reuse a one-time code) is refused.

## concurrency

Two or more actors on the same thing at once. Repeat the test at least 20 times, run the race detector (`go test -race`, TSan), and force the interleaving with a barrier or latch.
- **Lost update**: two writers; both changes survive or one gets a conflict error.
- **Double effect**: two identical requests released together give exactly one order, one charge.
- **Invariant**: a balance never negative, a stock count never below zero, under N parallel buyers.
- **Isolation**: a reader never sees another transaction's partial write.
- **Deadlock**: two resources locked in opposite order finish within a timeout.
- **Ordering**: events processed out of order end in the state the spec defines.
- Assert the invariant after all actors finish, never just "no error".

## idempotency

The same operation delivered more than once.
- Same request (same idempotency key or message id) N times gives one effect and the same reply every time.
- Same key with a different body gives the error the spec defines, never a second effect.
- Redelivery after a crash between the effect and the acknowledgement still gives one effect.
- Assert the state (one row, one charge), never just the status code.

## resilience

A dependency fails the way the spec anticipates: timeout, 5xx, connection refused, slow response.
- Inject the fault at a seam the ticket does not own (a stub server, a fault proxy, a mock of the third-party client), never by mocking the ticket's own code.
- The spec's behaviour holds: retry count and back-off, fallback value, error surfaced to the caller, no partial write; and the system recovers once the dependency is back.

## migration

Schema, backfill, or persisted-format changes.
- Run forward migration on realistic pre-migration data (including nulls, edge rows, and legacy versions) and verify existing reads/writes still work.
- Verify idempotency or re-run safety, and test rollback/down migration (or expand-contract compatibility with the previous app version) when the spec requires zero-downtime deploy.

## contract

The API between two services, driven by the consumer.
- Consumer side: the requests it sends and the responses it relies on, as a contract file.
- Provider side: verifies that contract against the running provider, with its state set up per interaction. Both sides must run, or it is not a contract test.

## property/fuzz

Generated inputs for parsers, serializers, encoders, state machines, or algebraic rules.
- **Property**: assert an invariant that must hold for all valid inputs (round-trip `decode(encode(x)) == x`, monotonicity, conservation of totals, idempotence). Seed the generator for reproducibility and keep shrunk counterexamples as regression tests.
- **Fuzz**: feed untrusted/malformed bytes to parsers and decoders; assert no panic, crash, OOM, or hang.

## mutation gate

Only for a severe module the user agreed to cover this way. A mutation tester runs over the classes that hold logic (not DTOs, records or config) and the command exits non-zero below the threshold (80% unless the project says otherwise). Surviving mutants are missing tests: add them, never lower the threshold. Ask these four questions before proposing it; all four answers go to the user as the reason:
1. **Persists**: does a bug leave wrong state that stays and compounds (count, balance, quota, stock, seat)?
2. **Silent**: would it go unnoticed until a reconciliation, customer or audit?
3. **Hard to undo**: could it be shipped, charged, booked or sent before anyone notices?
4. **Mutable logic**: does the rule live in hand-written comparisons, branches, arithmetic or loops? No when a lock, database constraint, schema or constant holds it (prove those with `concurrency`, `integration`, or boundary `unit` tests).

Propose when #4 is yes and at least two of #1–#3 are yes.
