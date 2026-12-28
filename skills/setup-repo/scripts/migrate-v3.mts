// Migrate an existing `.work/` and repo config from v2.x to v3.0.0.
// Idempotent: defaults to --dry-run; pass --apply to write changes.
//
//   node migrate-v3.mts [repo root] [--apply] [--accept-stale-reviews] [--work <dir>]
//
// Under `Storage: in-repo` the config and `.gitignore` are part of the code a review is pinned to, so changing them
// makes every recorded review out of date. While an open ticket has such a review, --apply writes nothing and lists it:
// deliver those tickets first, or pass --accept-stale-reviews and have them reviewed again.
//
// Automatically upgrades:
//   - config (`docs/agents/workflow.md` or `.work/config.md`): strips `/dev:` / `dev:` before the name of a skill
//     (never in `npm run dev:x` or a path), renames merged/renamed skills, maps hardcoded `sonnet`/`opus` model names
//     to `fast`/`strong`.
//   - `docs/agents/*.md`: the same skill name changes.
//   - `.work/notes.md`: updates `see workflow.md` pointer under `Storage: private`.
//   - `.gitignore`: under `Storage: in-repo`, ignores captures, handoffs, reports and raw review files in `.work/`.
//   - `.work/tickets/**/*.md`: converts invalid `**Status:** blocked` to `**Status:** waiting`,
//     drops the note in `## Test plan (added by ...)`, updates renamed skill names in `Applied:`, and pins `refs/work/snapshots/<ID>` for open
//     tickets whose `**Reviewed:**` tree object still exists in git.
// Reports (without inventing data):
//   - a config with no `Mode` line, a legacy `Git writes` line included: only a person chooses the Mode
//   - open tickets the v3 gates will refuse: `typed` in review, a subagent review with no `.work/reviews/<ID>.md`,
//     `## ` headings below `## Result`
//   - skills v3 renamed or removed that are still installed
//   - unsigned `D-n` decisions missing `By: ...`
//   - open tickets with raw `#<n>` blockers, missing `Tier`/`Contained`, or non-backticked `Proof:`
//   - `.claude/skills/verify-*/` directories that may need copying to `.agents/skills/` for Antigravity
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { header, isMain, metaBlock, readTickets, stripFences } from '../../plan-tickets/scripts/check-tickets.mts';
import { modeOf } from '../../session-progress/scripts/review-line.mts';
import { codeTree, readNotes } from '../../session-progress/scripts/state.mts';

const SKILL_RENAMES: [string, string][] = [
  ['implement-spec', 'implement-epic'],
  ['design-improve', 'design-deepen'],
  ['review-learn', 'docs-walkthrough'],
  ['plan-ticket-change', 'plan-tickets'],
  ['review-impact', 'review-code'],
  ['session-handoff', 'session-progress'],
  ['clarify-grill-docs', 'clarify-grill'],
  ['explore-research', 'explore-decide'],
  ['unslop', 'technical-writing'],
];

const RETIRED = ['clarify-explain', 'setup-need-install'];
const SKILL_NAMES = [
  ...readdirSync(resolve(import.meta.dirname, '../..'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name),
  ...SKILL_RENAMES.map(([from]) => from),
  ...RETIRED,
];
// The prefix goes only before the name of a skill: `npm run dev:e2e`, `dev:watch` and `/dev:rw` are not ours.
const PREFIXED = new RegExp(`(?<!\\b(?:run|npm|pnpm|yarn|bun)[ \\t]+)(?<![\\w.:/-])/?dev:(${SKILL_NAMES.join('|')})(?![\\w-])`, 'g');

const replaceSkillNames = (text: string): string => {
  let out = text.replace(PREFIXED, '$1');
  for (const [from, to] of SKILL_RENAMES) {
    out = out.replace(new RegExp(`\\b${from}\\b`, 'g'), to);
  }
  return out;
};

const gitOk = (cwd: string, ...args: string[]): boolean => {
  try {
    execFileSync('git', args, { cwd, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

const safeRefPart = (id: string): string => id.replace(/[^A-Za-z0-9._-]/g, '_');

export type MigrationReport = {
  changes: string[];
  warnings: string[];
  pinnedRefs: string[];
  /** Open tickets whose recorded review this migration would make out of date. */
  staleReviews: string[];
  applied: boolean;
};

export const migrateV3 = (repoRoot: string, { apply = false, workDir, acceptStaleReviews = false }: { apply?: boolean; workDir?: string; acceptStaleReviews?: boolean } = {}): MigrationReport => {
  const root = resolve(repoRoot);
  const work = resolve(workDir ?? join(root, '.work'));
  const changes: string[] = [];
  const warnings: string[] = [];
  const pinnedRefs: string[] = [];
  const staleReviews: string[] = [];
  // Nothing is written before the whole plan is known, so a refused --apply leaves the repo as it was.
  const writes: Array<() => void> = [];
  let editsCode = false;

  const maybeWrite = (file: string, next: string, prev: string, reason: string): void => {
    if (next === prev) return;
    changes.push(`${relative(root, file) || file}: ${reason}`);
    if (relative(work, file).startsWith('..')) editsCode = true;
    writes.push(() => writeFileSync(file, next, 'utf8'));
  };

  // 1. Config (`docs/agents/workflow.md` or `.work/config.md`)
  const workflowPath = join(root, 'docs/agents/workflow.md');
  const privateConfigPath = join(work, 'config.md');
  const isPrivate = !existsSync(workflowPath) && existsSync(privateConfigPath);
  const configPath = existsSync(workflowPath) ? workflowPath : existsSync(privateConfigPath) ? privateConfigPath : undefined;

  if (configPath) {
    const prev = readFileSync(configPath, 'utf8');
    let next = replaceSkillNames(prev);
    // Map legacy Claude model slugs on the Models line to host-agnostic roles.
    next = next.replace(/^([\s-]*\*\*Models:?\*\*.*)$/gim, (line) =>
      line
        .replace(/\b(claude-)?sonnet(-[0-9.-]+)?\b/gi, 'fast')
        .replace(/\b(claude-)?opus(-[0-9.-]+)?\b/gi, 'strong')
        .replace(/\b(claude-)?haiku(-[0-9.-]+)?\b/gi, 'fast'),
    );
    const reasons: string[] = [];
    if (replaceSkillNames(prev) !== prev) reasons.push('update skill names & strip dev: prefix');
    if (/\b(sonnet|opus|haiku)\b/i.test(prev) && /\b(fast|strong)\b/.test(next)) reasons.push('map model names to fast/strong roles');
    maybeWrite(configPath, next, prev, reasons.join('; ') || 'upgrade config for v3.0.0');
    if (!modeOf(next)) {
      const legacy = next.match(/^[\s-]*\*\*Git writes:?\*\*.*$/im)?.[0].trim().replace(/^-\s*/, '');
      warnings.push(`No Mode line in ${relative(root, configPath)}: v3 works as micromanagement and prints git commands${legacy ? ` ("${legacy}" is no longer read)` : ''}. To let the agent commit and push, a person writes "- **Mode**: \`empowerment\`"`);
    }
    const gone = RETIRED.filter((r) => new RegExp(`\\b${r}\\b`).test(next));
    if (gone.length) warnings.push(`${relative(root, configPath)} names skills that no longer exist: ${gone.join(', ')}`);
  } else {
    warnings.push('No docs/agents/workflow.md or .work/config.md found (run setup-repo).');
  }

  // The other files setup-repo seeds name skills too.
  const agentDocs = join(root, 'docs/agents');
  if (existsSync(agentDocs)) {
    for (const name of readdirSync(agentDocs).filter((n) => n.endsWith('.md') && n !== 'workflow.md')) {
      const file = join(agentDocs, name);
      const prev = readFileSync(file, 'utf8');
      const next = replaceSkillNames(prev);
      maybeWrite(file, next, prev, 'update skill names & strip dev: prefix');
      const gone = RETIRED.filter((r) => new RegExp(`\\b${r}\\b`).test(next));
      if (gone.length) warnings.push(`${relative(root, file)} names skills that no longer exist: ${gone.join(', ')}`);
    }
  }

  // Installing v3 adds its skills but leaves the old folders, which agents still load.
  const oldNames = [...SKILL_RENAMES.map(([from]) => from), ...RETIRED];
  const installed = oldNames.filter((n) => ['.claude/skills', '.agents/skills'].some((dir) => existsSync(join(root, dir, n, 'SKILL.md'))));
  if (installed.length) {
    warnings.push(`Skills that v3 renamed or removed are still installed: ${installed.join(', ')}. Ask the user, then: npx skills remove ${installed.join(' ')}`);
  }

  // 2. `.gitignore` for Storage: in-repo
  const gitignorePath = join(root, '.gitignore');
  if (!isPrivate && existsSync(join(root, 'docs/agents/workflow.md'))) {
    const prev = existsSync(gitignorePath) ? readFileSync(gitignorePath, 'utf8') : '';
    const lines = new Set(prev.split(/\r?\n/).map((l) => l.trim().replace(/\/$/, '')));
    // Captures, handoffs, HTML reports and unfiltered review reports stay on this machine.
    const missing = ['.work/proof/', '.work/handoff*', '.work/reports/', '.work/reviews/*-raw.md'].filter((p) => !lines.has(p.replace(/\/$/, '')));
    if (missing.length) {
      const next = `${prev ? prev.replace(/\n*$/, '\n') : ''}${missing.join('\n')}\n`;
      maybeWrite(gitignorePath, next, prev, `add ${missing.join(', ')} to .gitignore`);
    }
  }

  // 3. `.work/notes.md`
  const notesPath = join(work, 'notes.md');
  if (existsSync(notesPath)) {
    const prev = readFileSync(notesPath, 'utf8');
    let next = prev;
    if (isPrivate) {
      next = next.replace(/^# Notes \(format: see workflow\.md\)/m, '# Notes (format: see .work/config.md)');
    }
    maybeWrite(notesPath, next, prev, 'fix notes.md config pointer for Storage: private');

    const unsigned = readNotes(next)
      .filter((n) => n.kind === 'decision' && !/\bBy: (user|explore-decide|agent, easy to undo)\b/.test(n.text))
      .map((n) => n.id);
    if (unsigned.length) {
      warnings.push(`Unsigned D-n decisions in .work/notes.md (append "By: user | explore-decide | agent, easy to undo"): ${unsigned.join(', ')}`);
    }
  }

  // 4. `.work/tickets/**/*.md`
  const ticketsDir = join(work, 'tickets');
  const isGit = gitOk(root, 'rev-parse', '--git-dir');
  let tree: string | undefined | null = null;
  const codeNow = (): string | undefined => {
    if (tree === null) {
      try { tree = codeTree(root, work); } catch { tree = undefined; }
    }
    return tree;
  };
  if (existsSync(ticketsDir)) {
    const { tickets, misnamed } = readTickets(ticketsDir);
    for (const m of misnamed) warnings.push(`Misnamed ticket file (not parsed): ${relative(root, m)}`);

    for (const t of tickets) {
      const prev = readFileSync(t.file, 'utf8');
      let next = prev;
      const reasons: string[] = [];

      // Replace invalid `**Status:** blocked` with `**Status:** waiting`.
      if (/^\*\*Status:\*\*[ \t]*blocked\b/m.test(next)) {
        next = next.replace(/^(\*\*Status:\*\*[ \t]*)blocked\b/m, '$1waiting');
        reasons.push('Status: blocked -> waiting');
      }

      // Update renamed skills in `Applied:` line inside `## Result`.
      const updatedApplied = next.replace(/^(Applied:.*)$/gm, (line) => replaceSkillNames(line));
      if (updatedApplied !== next) {
        next = updatedApplied;
        reasons.push('update skill names in Applied:');
      }

      // The v2 template put a note after this heading.
      const plainHeading = next.replace(/^## Test plan[ \t]*\([^)\n]*\)[ \t]*$/m, '## Test plan');
      if (plainHeading !== next) {
        next = plainHeading;
        reasons.push('plain ## Test plan heading');
      }

      maybeWrite(t.file, next, prev, reasons.join('; '));

      // Pin GC-proof snapshot ref for open tickets with an existing git tree SHA.
      const meta = metaBlock(next);
      const reviewed = header(meta, 'Reviewed') ?? '';
      const review = header(meta, 'Review') ?? '';
      const isOpen = t.status === 'in-progress' || t.status === 'in-review';
      if (isGit && isOpen && /^[0-9a-f]{40,64}$/.test(reviewed) && gitOk(root, 'cat-file', '-e', `${reviewed}^{tree}`)) {
        const ref = `refs/work/snapshots/${safeRefPart(t.id)}`;
        pinnedRefs.push(`${t.id} -> ${ref} (${reviewed.slice(0, 7)})`);
        writes.push(() => { if (!gitOk(root, 'update-ref', ref, reviewed)) warnings.push(`${t.id}: git could not write ${ref}`); });
        if (/^(?:subagents: |self$)/.test(review) && reviewed === codeNow()) staleReviews.push(t.id);
      }

      // Non-mutating warnings for items requiring human judgement.
      if (t.status !== 'done' && t.status !== 'dropped') {
        const rawHash = t.blockedBy.filter((b) => b.startsWith('#'));
        if (rawHash.length) warnings.push(`${t.id}: raw tracker blocker ${rawHash.join(', ')} (prefer GH-<n> / GL-<n>)`);
        if (t.type !== 'spike' && isOpen && !header(meta, 'Tier')) {
          warnings.push(`${t.id}: missing **Tier:** line in header`);
        }
        if (t.type !== 'spike' && isOpen && !header(meta, 'Contained')) {
          warnings.push(`${t.id}: missing **Contained:** line in header`);
        }
        if (isOpen && review === 'typed' && t.status === 'in-review') {
          warnings.push(`${t.id}: in review as \`typed\`; v3 closes it only once you reviewed it: write "**Review:** by user: <your words>", or run review-code ${t.id}`);
        }
        if (isOpen && review.startsWith('subagents: ') && t.status === 'in-progress' && !existsSync(join(work, 'reviews', `${t.id}.md`))) {
          warnings.push(`${t.id}: reviewed by subagents, but v3 delivers it only with their report in .work/reviews/${t.id}.md: run review-code ${t.id} again`);
        }
        const below = stripFences(next).split(/^## Result.*$/m)[1]?.match(/^## .+$/m)?.[0];
        if (isOpen && below) warnings.push(`${t.id}: "${below}" stands below ## Result. v3 reads Result only up to the next ## heading: make it ### and keep the Verdict, Proof and Applied lines above it`);
        const proofLine = next.match(/^Proof:[ \t]*(.*)$/m)?.[1]?.trim();
        if (t.type !== 'spike' && isOpen && proofLine && !/^`|^by hand:/i.test(proofLine)) {
          warnings.push(`${t.id}: Result Proof line is not wrapped in backticks or "by hand:"`);
        }
      }
    }
  }

  // 5. Check `.claude/skills/verify-*/` for Antigravity/Codex parity.
  const claudeSkills = join(root, '.claude/skills');
  if (existsSync(claudeSkills)) {
    const verifyDirs = readdirSync(claudeSkills).filter((name) => {
      if (!name.startsWith('verify-')) return false;
      try { return statSync(join(claudeSkills, name)).isDirectory(); } catch { return false; }
    });
    for (const v of verifyDirs) {
      if (!existsSync(join(root, '.agents/skills', v))) {
        warnings.push(`.claude/skills/${v} exists without .agents/skills/${v} (run setup-verify to sync for Antigravity/Codex)`);
      }
    }
  }

  if (!editsCode) staleReviews.length = 0;
  const applied = apply && (acceptStaleReviews || !staleReviews.length);
  if (applied) for (const write of writes) write();
  return { changes, warnings, pinnedRefs, staleReviews, applied };
};

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const dryRun = args.includes('--dry-run');
  if (apply && dryRun) {
    console.error('migrate-v3: pass either --apply or --dry-run, not both');
    process.exit(1);
  }
  const workIdx = args.indexOf('--work');
  const workDir = workIdx === -1 ? undefined : args.splice(workIdx, 2)[1];
  const acceptStaleReviews = args.includes('--accept-stale-reviews');
  const rest = args.filter((a) => a !== '--apply' && a !== '--dry-run' && a !== '--accept-stale-reviews');
  if (rest.some((a) => a.startsWith('-')) || rest.length > 1) {
    console.error('migrate-v3: usage: node migrate-v3.mts [repo root] [--apply | --dry-run] [--accept-stale-reviews] [--work <dir>]');
    process.exit(1);
  }
  const root = rest[0] ?? '.';
  const report = migrateV3(root, { apply, workDir, acceptStaleReviews });
  const mode = report.applied ? 'APPLIED' : apply ? 'REFUSED, nothing written' : 'DRY-RUN';
  console.log(`migrate-v3 (${mode}): ${report.changes.length} file edit(s), ${report.pinnedRefs.length} snapshot ref(s), ${report.warnings.length} warning(s)`);
  for (const c of report.changes) console.log(`  [edit] ${c}`);
  for (const r of report.pinnedRefs) console.log(`  [pin]  ${r}`);
  for (const w of report.warnings) console.log(`  [warn] ${w}`);
  if (report.staleReviews.length) {
    const ids = report.staleReviews.join(', ');
    if (report.applied) console.log(`  [warn] the review of ${ids} is now out of date: have it reviewed again before delivery`);
    else console.log(`\n${ids}: reviewed and not delivered yet. These edits change files the review is pinned to, so v3 would ask for a new review.\nDeliver first, or pass --apply --accept-stale-reviews and review again.`);
    if (apply && !report.applied) process.exit(1);
  }
  if (!apply && (report.changes.length || report.pinnedRefs.length)) {
    console.log('\nRe-run with --apply to write these changes.');
  }
}
