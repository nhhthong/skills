# Primary-Source Research

Use this playbook when answering a question about an external library, framework, SDK, API, CLI tool, spec, or standard—either standalone or during `explore-decide`.

## 1. Pin the version first

Before querying docs or Context7, check the repo's manifest and lockfile (`package.json`, `package-lock.json`, `pnpm-lock.yaml`, `Cargo.toml`, `Cargo.lock`, `pyproject.toml`, `go.mod`, etc.) to get the **exact installed version** (or target version if adding a new dependency). Never rely on undated or mismatched-version docs.

## 2. Sync vs. background and role split

- **Caller controls execution mode:** run **synchronously** (wait for findings) when the answer blocks the current decision or ticket; run in the **background** when gathering non-blocking reading legwork.
- **Honor `Subagents` config:** check `docs/agents/workflow.md` or `.work/config.md` (`Subagents: ask first`, `Models:` `explore:`). If subagents are declined or unavailable, run the research yourself.
- **Separate reading from writing:** if you spawn a research subagent, keep it **read-only**—its job is to investigate and return structured sourced findings. The **lead agent** writes the saved Markdown file.

## 3. Primary-source hierarchy

1. **Context7** (when available in the session): resolve the library ID, query docs matching the pinned version from step 1, and note the library ID, version, and returned page/section.
2. **Official docs, specs, or first-party source code** (when Context7 is absent, stale, or misses the library): read official documentation, RFCs, or the library's own source/types directly. State which route was used.
3. **Never rely on secondary blog posts** as proof when a primary source exists; follow every claim back to the source that owns it.

## 4. Save findings (lead agent)

Write findings to `.work/research/<slug>.md` when `.work/` exists; otherwise match the repo's existing research/docs convention (or return them in the reply if no file is needed).

```markdown
# <Topic / Question>

- **Date:** YYYY-MM-DD
- **Target / Version:** <package@x.y.z or N/A>
- **Route:** Context7 (<library-id>) | Official docs | Source code

## Findings
- <Claim> — [Source title or file](<url-or-path>)

## Gaps & Unverified Points
- <What primary sources did not cover or what needs a live run / `explore-prototype`>
```
