# Runtime Forensics (Live Process Investigation)

Use this playbook when the bug only manifests in a running process: hangs, deadlocks, event-loop stalls, growing memory, CPU spikes, or live browser/network state.

## 0. Whose process is it

One you started on this machine: go on. Any other (production, staging, a shared host, a process a person started): **ask before the first capture**, in every `Mode`, and say what it does to the process. Profilers and heap snapshots pause or slow it. Never add load, trigger repros or perturb it: do that on a local or disposable copy.

## 1. Capture from the live process

Save all captures into `.work/proof/` (gitignored) and **redact secrets** before quoting any output:

- **CPU / event-loop stall**: attach a profiler (`node --cpu-prof`, V8 inspector `Profiler.start`/`stop`, `py-spy`, `pprof`, `perf record`, `sample`/`spindump`) while the symptom is actively occurring.
- **Memory leak / OOM**: take **two** heap snapshots separated by a known number of repro cycles (baseline → trigger N times → GC → snapshot 2) so you can diff retained allocations.
- **Browser / UI / network**: capture a CDP trace, HAR, or console/network timeline via Playwright/headless browser.
- **Hangs / deadlocks**: capture thread/goroutine/stack dumps (`jstack`, `kill -SIGQUIT` for a JVM only since it kills Node and Go processes, `gdb`/`lldb`, `pprof /debug/pprof/goroutine?debug=2`) and open FDs/sockets (`lsof`, `ss`).

## 2. Delegate large-artifact parsing

Raw traces, `.cpuprofile`, `.heapsnapshot`, and verbose dumps easily exceed tens of thousands of tokens. Never dump raw multi-hundred-KB artifacts into the main conversation context:

- Check `Subagents` in `docs/agents/workflow.md` or `.work/config.md`. If `Subagents: ask first`, ask once before delegating; otherwise spawn a read-only subagent (using the `explore` model role) to summarize the artifact or convert it via [trace-forensics.md](trace-forensics.md).
- If subagents are unavailable or declined, run targeted scripts/SQL queries locally and print only the top 10–20 aggregated rows.

## 3. Prove the mechanism live before editing

Do not jump from a hot frame or large object to a code edit:

1. State the exact causal chain from the live capture (e.g. "function `A` holds a closure referencing `B` in map `M` on every reconnect, growing by X KB/cycle").
2. Predict what a live perturbation or targeted probe will show (e.g. "triggering 50 reconnects increases `M` entries by 50 and retained size by ~50X").
3. Run that probe against the live process (or the copy, per step 0) and confirm the prediction.
4. Only then move to [fix-cleanup.md](fix-cleanup.md) — or to `test-benchmark` / `perf-hillclimb` if the issue is a performance regression rather than a correctness/leak bug.

Adapted from pstack (Lauren Tan, MIT): runtime forensics principles.
