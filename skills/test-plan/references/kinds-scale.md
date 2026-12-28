# Performance & Scale Test Kinds

Read only the sections for the kinds chosen in [choosing.md](choosing.md). Every measurement here follows `test-benchmark` (vet the limiter, tuning, errors, repeat runs, and end-to-end share). When optimizing a metric iteratively against a target, use `perf-hillclimb`.

Never invent a threshold: if the spec states no latency, throughput, or load number, write no test and record the missing number as an open point.

## perf

Latency and throughput of one operation.
- Only with a number from the spec (e.g. p95 under 200 ms, 1,000 requests per second).
- The command exits non-zero when the threshold is missed.
- Report median and range across alternating runs per `test-benchmark`.

## load

The system at the load the spec expects (e.g. 500 concurrent users for N minutes).
- Error rate and latency percentiles stay inside the spec's numbers for the whole run.
- Spike (a sudden jump) or soak (hours) only when the spec names them.

## stress

Beyond the spec's limit.
- The system fails the way the spec allows (a 429, queueing, degraded mode), never by losing or corrupting data.
- Confirm the system recovers cleanly once load drops back inside normal limits.
