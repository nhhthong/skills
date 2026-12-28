# Performance Mantras (Cheapest First)

Order optimization hypotheses from top to bottom. Higher mantras delete entire classes of work and usually yield larger, simpler wins than low-level micro-tuning. Re-profile after each accepted win—the limiter shifts as you climb.

## 1. Don't do it

Eliminate unnecessary work completely before trying to make it faster.
- Drop unused fields, redundant serialization/deserialization, duplicate validations, dead logging on hot paths, and speculative allocations.
- Short-circuit early when inputs are empty, unchanged, or already decided.

## 2. Don't do it again

Avoid repeating identical work across iterations, requests, or callers.
- Memoize pure computations, hoist invariants out of loops, reuse compiled regexes, prepared statements, buffers, and connection pools.
- Cache stable lookups with an explicit invalidation or TTL strategy.

## 3. Do it less

Shrink the amount of data touched or the number of round trips.
- Batch queries, writes, and RPCs (fix N+1); filter and project as close to the data source as possible.
- Paginate, bound scans with indexes, stream instead of buffering whole payloads, and trim payload size.

## 4. Do it later

Move non-critical work off the synchronous hot path.
- Lazy-initialize heavy dependencies and defer parsing/formatting until a value is actually read.
- Push notifications, analytics, audit writes, or cleanup to asynchronous queues/background jobs (when consistency allows).

## 5. Do it when they're not looking

Shift work ahead of time to idle or write-time paths.
- Precompute aggregates, materialized views, lookup tables, or static assets at build/ingest time.
- Warm caches or pools before traffic hits the critical path.

## 6. Do it concurrently

Overlap independent work once single-thread waste is gone.
- Run independent I/O calls in parallel with bounded concurrency; pipeline producer/consumer stages.
- Reduce lock scope, shard contended structures, or switch to lock-free / read-optimized patterns when a profiler shows lock contention.

## 7. Do it cheaper

Only after mantras 1–6 are exhausted, optimize the remaining work itself.
- Replace $O(n^2)$ algorithms or wrong data structures (map/set/heap vs linear scan); avoid unnecessary copies and allocations in inner loops.
- Switch to a faster parser/codec, compact memory layout, or native/compiled hot path—always re-verifying against `test-benchmark`.
