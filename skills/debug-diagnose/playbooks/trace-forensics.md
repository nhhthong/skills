# Trace Forensics (Offline Capture Analysis)

Use this playbook when you have a fixed capture file: `.cpuprofile`, `.heapsnapshot`, Chrome trace JSON, `pprof`, `perf`, or macOS `spindump`.

## 1. Transform into SQLite first

Never grep raw multi-megabyte JSON/text profiles or eyeball truncated dumps. Write a small throwaway script in `.work/proof/` (Python `sqlite3` or Node `node:sqlite`) to ingest the capture into a local SQLite database (e.g. `.work/proof/trace.sqlite`):

- **CPU profiles (`.cpuprofile` / `spindump` / `perf`)**: tables `nodes(id, function_name, url, line, col, parent_id, hit_count)` and `samples(idx, node_id, time_delta_us)`.
- **Heap snapshots (`.heapsnapshot`)**: tables `nodes(id, type, name, self_size, edge_count)` and `edges(from_id, to_id, type, name_or_index)` (optionally precompute dominators or BFS shortest retainer paths from GC roots).
- **Timeline / CDP traces**: table `events(ts, dur, pid, tid, cat, name, args_json)`.

## 2. Require symbol resolution

Before blaming any function or library:

- Resolve minified JS/TS frames through `.map` source maps (`source-map` / `node` script).
- Resolve native frames (`0x...`, stripped symbols) via `addr2line`, `atos`, `llvm-symbolizer`, or `c++filt` / `rustfilt`.
- If symbols or source maps are missing and frames remain opaque, state that explicitly and ask for matching debug symbols/source maps rather than guessing from frame offsets.

## 3. Query hot trees and retainer chains

Run repeatable SQL queries against `.work/proof/trace.sqlite` and quote only the summarized result tables:

- **CPU hot spots**: top self-time functions, top inclusive (call-tree) paths, and time distribution across phases/threads.
- **Heap leaks**: diff retained counts and `self_size` by `(type, name)` between baseline and post-cycle snapshots; trace the **shortest GC retainer chain** from a leaking object back to its root (global, timer, listener, cache).
- **Stalls / tail latency**: filter `events` by `dur > threshold`, group by `name`/`cat`, and inspect overlapping main-thread/GC/IO slices.

Once the root mechanism is proven from the symbolicated queries, proceed to [fix-cleanup.md](fix-cleanup.md) (or `test-benchmark` / `perf-hillclimb` for performance regressions).

Adapted from pstack (Lauren Tan, MIT): trace forensics principles.
