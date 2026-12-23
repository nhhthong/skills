---
name: plan-spec
description: "Turn a source (a requirement document, a roadmap, or the current conversation) into a spec: an index of requirement codes, or a full spec. No interview. Starts on request, or on its own under empowerment mode."
---

**Who starts this.** The user asks for it (types it or names it), or `Mode` in `workflow.md` is `empowerment` and the work has reached this step. In any other case, tell the user which command to type, and stop.

This skill takes the source and codebase understanding and produces a spec. Do NOT interview the user; just synthesize what you already know.

Read this repo's configuration: `docs/agents/issue-tracker.md` and `docs/agents/workflow.md` (reached from `CLAUDE.md`), or `.work/config.md` when storage is private. If neither exists, tell the user to run `/dev:setup-repo`.

## Process

1. Pick the branch from the source:

   - **A structured document** (checklists, phases, exit criteria; a roadmap or a numbered requirement list): write a **spec index**. Never copy the document's content into a new file; the document stays the single source.
   - **A conversation, or loose documents**: write a **full spec**: read [FULL-SPEC.md](FULL-SPEC.md) for the seams to sketch and the template.

2. If the repo has code, explore it to understand the current state, if you haven't already. Use the project's domain vocabulary throughout, and respect any ADRs in the area you're touching. With no code yet, skip this step.

3. Write the spec, then publish it. A spec index goes to `.work/spec-index.md`. A full spec goes to the issue tracker (for a local tracker, `.work/spec.md`). Do not apply any label. With the spec under `.work/`, run `node <skills folder>/session-progress/state.mts --check spec` (`<skills folder>` is the parent of the folder this file was loaded from) and supply what it lists until it prints `complete`.

4. Report the open points and who owes each answer. Next step: `/dev:plan-tickets`.

## Spec index

One line per requirement: a stable code, a few words saying where it is in the source, and a status. Codes are `R<group>.<n>`; metrics are `M<n>`. Use the template in [SPEC-INDEX.md](SPEC-INDEX.md).

Three status marks:

- ✅ decided
- ⚠️ open: someone owes an answer
- ❌ blocked by an outside party

Rules:

- Every item in the source gets exactly one code, and every code gets one status. This is the completion criterion. Unnumbered constraints get the group `R0`.
- A value the source says is undecided, or that a requirement cannot be built without, is an **open point**, not a default. A detail the source is merely silent on (the order of two checks, an id format) is not an open point: the ticket that meets it settles it in its own step 2 (asks under `micromanagement`, decides under `empowerment`) and records a `D-n` line. A default looks decided and nobody asks again. Write: the question, who owes it, since when, and which requirement or ticket needs it first.
- An open point marks only the requirement that states the missing value (`R3.1` "a limit will apply, number not confirmed"), never the other requirements that touch the same field.
- Where the source contradicts itself (a name used two ways, a decision recorded as open in one place and settled in another), list both readings as an open point and ask. Never pick the newer.
- Decisions made in conversation get one line in `## Decisions`. Record the decision in `.work/notes.md` first (a `D-n` line), then start the index line with that code; never number decisions in the index. When a decision is superseded, change its line to the new code. The full text lives in one place only: the ADR if there is one, else the notes line.
- List what the source puts out of scope.
- List the infrastructure the source names, in the order it is first needed, as a table of component, first needed by, and status. Do not decide anything new here; `explore-decide` does that when a ticket first needs a component.
