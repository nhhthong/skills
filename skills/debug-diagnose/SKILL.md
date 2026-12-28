---
name: debug-diagnose
description: Diagnosis loop for hard bugs and performance regressions. Use when the user says "diagnose"/"debug this", or reports something broken/throwing/failing/slow.
---

# Debug Diagnose

A discipline for hard bugs and regressions. Skip phases only when explicitly justified.

## Before Phase 1

- **Domain context**: read `GLOSSARY.md` and relevant ADRs if present.
- **Prior attempts**: if `.work/notes.md` exists, normalize the error (strip paths, line numbers, ids, timestamps, ports) and `grep -i` for it and the module name. If an `I-n` matches, read its `A-n`/`F-n` lines (`grep -w 'I-<n>' .work/notes.md`), skip approaches marked `failed`, and report what you found in one line.
- **Standalone fallback**: if `.work/notes.md` does not exist, do not fail or create `.work/` unasked — track `I-n`, `A-n`, and `F-n` inline in your session notes instead.
- **Redact secrets**: replace every secret with `<REDACTED>` before showing commands, outputs, or captures. Build loops against env vars and quote only signal-carrying lines from artifacts. If redacted output is insufficient, ask the user (under `Mode: empowerment`, log `OPEN:` in `## Result`, set ticket `Status: waiting`, and move on).

## Mode behavior

Check `Mode` in `docs/agents/workflow.md` or `.work/config.md` (default: `micromanagement`):
- **`micromanagement`**: yield after presenting ranked hypotheses (Phase 3) and before irreversible changes so the user can re-rank or intervene.
- **`empowerment`**: log decisions and rankings, then proceed without blocking.

## Route to the right playbook

| Situation | Playbook / Reference |
|---|---|
| Standard bug (Phases 1–3: tight red loop, minimise, ranked hypotheses) | [playbooks/repro-loop.md](playbooks/repro-loop.md) |
| Loop is hard, flaky, slow, or needs HITL | [references/loops.md](references/loops.md) |
| Live process hang, leak, stall, or browser/network state | [playbooks/runtime-forensics.md](playbooks/runtime-forensics.md) |
| Offline capture (`.cpuprofile`, `.heapsnapshot`, trace, spindump) | [playbooks/trace-forensics.md](playbooks/trace-forensics.md) |
| Two failed attempts share one belief, or fix is a guard/retry/cast | [references/premise.md](references/premise.md) |
| Instrument, write seam regression test, fix, and clean up (Phases 4–6) | [playbooks/fix-cleanup.md](playbooks/fix-cleanup.md) |

## Performance regressions

Do not guess from logs. Measure a baseline first, vet numbers with `test-benchmark`, use [playbooks/runtime-forensics.md](playbooks/runtime-forensics.md) or [playbooks/trace-forensics.md](playbooks/trace-forensics.md) to isolate the bottleneck, and iterate on optimizations with `perf-hillclimb`.
