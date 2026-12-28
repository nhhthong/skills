---
name: test-benchmark
description: "Vet a performance number: limiter, tuning, errors, repeats, end-to-end share. Use when you measure a speedup, regression, latency or throughput."
metadata:
  credits:
    skill: benchmark-checklist
    author: Lauren Tan
    organisation: pstack
    url: "https://github.com/cursor/plugins/blob/main/pstack/skills/benchmark-checklist/SKILL.md"
---

# Test Benchmark

A performance number is a claim. Answer each question below with evidence from a run, not with a guess about the code.

For a quick ballpark the user asked for, one run is enough: still answer questions 4 and 7, and say it is one run. A choice between options is never a ballpark.

## Before you run

- Write the claim you expect to make, in the words you would ship: "export is 30% faster at p50 on the 60k-row dataset". The questions test that sentence.
- Read the measurement script: what it times, what it counts, what it ignores.
- Check the machine's load (`uptime`, `nproc` on Linux or `sysctl -n hw.ncpu` on macOS). When something else is running and cannot be stopped, alternate the two sides so both see the same noise, and say so.

## The questions

1. **Why not twice as good?** Name the limiter: a core, a lock, the disk, the network, or the load generator itself. Find it with a profiler or system counters in a separate run you do not report (profiling slows the work): Linux (`pidstat -u -r -d 1`, `perf record`, `strace -c`), macOS (`sample`, Instruments/`xctrace`, `dtruss`), or language profilers (`node --cpu-prof`, `py-spy record`, `go tool pprof`). Map the hot spot to source. A limiter guessed from reading code is not a limiter.
2. **Was each side tuned?** Run every side the way production runs it: release build, production flags, pools, batching, indexes, warm or cold caches as production has them, same versions and data. A side on defaults means you compared configurations, not implementations. When the limiter is a setting (pool size, buffer, flag), tune it and re-measure before naming a winner. When a side cannot be tuned, there is no winner.
3. **Does it break a limit?** Do the arithmetic: bytes/sec against disk and network bandwidth, ops/sec against cores. A result past a physical limit measured something else: a cache, a no-op, or a bug.
4. **Did it error?** Count failures and non-success responses, and verify outputs are correct, not only present. Rejections are fast; timeouts are slow. When the script does not count errors, add the count.
5. **Does it repeat?** At least 5 runs per side, alternating (A, B, A, B) so warm-up and drift favour neither. Report median and range for both sides. A gap smaller than the run-to-run spread is no measurable difference. When ranges overlap and the call still matters, run more and compute Mann-Whitney U with a short script—never mental math (e.g. `python3 -c "from scipy.stats import mannwhitneyu; print(mannwhitneyu(a, b))"`).
6. **Does it matter?** Next to a micro result, measure the end-to-end path a user waits on, with realistic data and concurrency, and state the micro result's share of the whole. Removing 10% of the path makes the whole at most ~11% faster; a 2x speedup on 1% is invisible.
7. **Did the work happen?** Confirm the work ran inside the timed region: the request reached the server, rows were written, the result was used. Lazy code, unawaited promises, and timeouts produce numbers for work that never ran.

## Reply

Lead with the verdict: **faster**, **slower**, **no measurable difference**, or **inconclusive**. Then state the number with its unit, run count, ranges for **both** sides, and the limiter—for example: `"p50 41 ms (range 39–43 ms) to 33 ms (range 32–35 ms), median of 7 alternating runs per side, bound by JSON parsing on one core."`

The verdict is **inconclusive** when you cannot name the limiter, a side ran untuned, or questions 4 and 7 have no answer; name what is missing. Save raw runs in `.work/proof/` when `.work/` exists (otherwise include them inline or in a path the user names) and point to them. A pull request carries one headline number; the rest stays in the proof file.
