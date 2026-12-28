# Slice an epic into tickets

Use this playbook from [SKILL.md](../SKILL.md) to turn one epic into verified, published tracer-bullet tickets.

## 1. Explore existing code (when code exists)

Understand current modules, entry points, and test commands. Use the project's domain glossary vocabulary (or `glossary` notes in `.work/notes.md`), and respect ADRs in the area you touch. Look for prefactoring opportunities ("make the change easy, then make the easy change").

## 2. Draft vertical slices

**Two-way planning for large or entangled epics:** use [../references/two-way.md](../references/two-way.md) when subagents are available (honoring `Subagents: ask first` in `workflow.md`) and any of these holds:
- **Large:** expected `> 5` tickets.
- **Crosses a named system:** an existing service, partner API, queue, or consumer sends to or receives from it (unnamed HTTP clients of a new route do not count).
- **Existing data changes shape:** a migration, backfill, or format already used by deployed code or stored rows (a brand-new table does not count).
- **Severe and spread out:** money, auth, permissions, personal data, or deletes across `> 3` tickets.
- **Requested by user.**

Otherwise write one draft. Without subagents, write one draft too (two drafts by one author are not independent). Either way, state `Two-way: ran` or `Two-way: skipped, <reason>` before showing the breakdown.

### Vertical-slice rules
- Each slice cuts a narrow, **complete** path through every layer (schema, API, UI, tests) — vertical, not horizontal.
- Each completed slice is demoable or verifiable on its own, fits one fresh context window, and stays under the PR size cap in `workflow.md`.
- Prefactoring comes first.
- Tests belong to the ticket whose behaviour they prove; ADRs belong to the ticket that needs the decision. Never cut a "write tests" or "write the ADR" ticket.
- Fold small chores of the same kind (config, ignore files, Makefile targets) into one ticket.

### Wide refactors (the exception)
When one mechanical change (renaming a column, retyping a shared symbol) fans across call sites so no vertical slice can land green, sequence it as **expand-contract**:
1. **Expand:** add the new form beside the old so nothing breaks.
2. **Migrate:** move call sites in batches sized by blast radius (per package/directory), each batch blocked by expand, keeping CI green per ticket because the old form remains.
3. **Contract:** delete the old form once no caller remains, blocked by every migrate batch, in the **same epic** as expand (no lingering internal compatibility layer).
If batches cannot stay green alone, keep the sequence on a shared integration branch where every batch blocks a final integrate-and-verify ticket; state plainly that green proof lands only on that final ticket.

### Ordering, infrastructure, and open points
- **Blocking edges:** declare only genuine blockers. Number tickets **riskiest unknown first** (spikes, new infrastructure, or least-certain approaches before routine work).
- **Infrastructure arrives with the first ticket that needs it:** never cut an unused "infra first" ticket. For a component not yet in place and not fixed by the source, invoke `explore-decide` (infrastructure branch), put its acceptance criteria into that first ticket, and record it in `**New infrastructure:**`.
- **Open points:** an open point holds back only the requirement it names; decided requirements never wait.
  - *Source is merely silent* (no outside owner): mark `✅` in spec index and cut the ticket; the ticket settles it in step 2 with a `D-n` line. Hard-to-reverse choices (data store, public API, service boundary, auth, money) never settle in passing — run `explore-decide`.
  - *Outside person owes the answer*: cut no ticket and no spike; leave it `⚠️`/`❌`, mark epic `waits on O-n`.
  - *Answer changes the breakdown*: settle now with `explore-decide` (or `explore-prototype` when only a run can tell).
  - *Answer only changes a value inside one ticket*: add a `spike` ticket in that ticket's `Blocked by`.

## 3. Challenge high-risk breakdowns

For high-risk epics (`> 5` tickets, `>= 1` one-way door, or `Mode: empowerment` on a non-trivial epic), run `plan-challenge` on the draft before publishing so proved contradictions or framing flaws are caught before ticket files are written.

## 4. Show and self-check the breakdown

Present the `Two-way:` line, then a numbered list with **Title**, **Type**, **Blocked by**, **What it delivers**, and **Proof**. Check granularity, minimal blocking edges, and merge/split balance. Proceed to step 5 without waiting; ask only when a requirement is ambiguous or two breakdowns fit equally well (under `empowerment`, pick the recommended breakdown and write an `ASK:` line).

## 5. Publish and lint

- **Local files:** write one file per ticket under `.work/tickets/<epic-slug>/<NN>-<ID>-<slug>.md` (numbered `01` upwards, blockers first, ID by tracker doc's "Next id" rule) using [../references/ticket-template.md](../references/ticket-template.md). Update `## Epics` in `.work/spec-index.md` to `cut`.
  - Run `node <skills folder>/session-progress/scripts/state.mts --check spec` until `complete`.
  - Run `node <skill folder>/scripts/check-tickets.mts .work/tickets --epic <epic-slug> --covers <decided requirement codes, comma-separated>` until exit 0.
  - Under `Mode: empowerment`, commit the planning files **only when `Storage: in-repo`** (use `Commit title` from `workflow.md`, type `chore`, epic slug as ticket ID). Never commit `.work/` when `Storage: private`.
- **Real issue tracker (GitHub, GitLab, Linear, ...):** follow [../references/real-tracker.md](../references/real-tracker.md).
