// Migrate an existing `.work/` and repo config from v2.x to v3.0.0.
// Safe and idempotent: defaults to --dry-run; pass --apply to write changes.
//
//   node migrate-v3.mts [repo root] [--apply] [--work <dir>]
//
// Automatically upgrades:
//   - config (`docs/agents/workflow.md` or `.work/config.md`): strips `/dev:` / `dev:` prefixes,
//     renames merged/renamed skills, maps hardcoded `sonnet`/`opus` model names to `fast`/`strong`,
//     renames legacy `Git writes: run` to `Mode: empowerment`.
//   - `.work/notes.md`: updates `see workflow.md` pointer under `Storage: private`.
//   - `.gitignore`: ensures `.work/proof/` is ignored under `Storage: in-repo`.
//   - `.work/tickets/**/*.md`: converts invalid `**Status:** blocked` to `**Status:** waiting`,
//     updates renamed skill names in `Applied:`, and pins `refs/work/snapshots/<ID>` for open
//     tickets whose `**Reviewed:**` tree object still exists in git.
// Reports (without inventing data):
//   - unsigned `D-n` decisions missing `By: ...`
//   - open tickets with raw `#<n>` blockers, missing `Tier`/`Contained`, or non-backticked `Proof:`
//   - `.claude/skills/verify-*/` directories that may need copying to `.agents/skills/` for Antigravity
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { header, isMain, metaBlock, readTickets } from '../../plan-tickets/scripts/check-tickets.mts';
import { readNotes } from '../../session-progress/scripts/state.mts';

const SKILL_RENAMES: [string, string][] = [
  ['setup-need-install', 'setup-tools'],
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

const replaceSkillNames = (text: string): string => {
  let out = text.replace(/\/dev:([a-z-]+)/g, '$1').replace(/\bdev:([a-z-]+)/g, '$1');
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
  applied: boolean;
};

export const migrateV3 = (repoRoot: string, { apply = false, workDir }: { apply?: boolean; workDir?: string } = {}): MigrationReport => {
  const root = resolve(repoRoot);
  const work = resolve(workDir ?? join(root, '.work'));
  const changes: string[] = [];
  const warnings: string[] = [];
  const pinnedRefs: string[] = [];

  const maybeWrite = (file: string, next: string, prev: string, reason: string): void => {
    if (next === prev) return;
    changes.push(`${relative(root, file) || file}: ${reason}`);
    if (apply) writeFileSync(file, next, 'utf8');
  };

  // 1. Config (`docs/agents/workflow.md` or `.work/config.md`)
  const workflowPath = join(root, 'docs/agents/workflow.md');
  const privateConfigPath = join(work, 'config.md');
  const isPrivate = !existsSync(workflowPath) && existsSync(privateConfigPath);
  const configPath = existsSync(workflowPath) ? workflowPath : existsSync(privateConfigPath) ? privateConfigPath : undefined;

  if (configPath) {
    const prev = readFileSync(configPath, 'utf8');
    let next = replaceSkillNames(prev);
    next = next.replace(/(\*\*Git writes:?\*\*:?\s*`?)run(`?)/gi, '**Mode**: `empowerment`');
    // Map legacy Claude model slugs on the Models line to host-agnostic roles.
    next = next.replace(/^([\s-]*\*\*Models:?\*\*.*)$/gim, (line) =>
      line
        .replace(/\b(claude-)?sonnet(-[0-9.-]+)?\b/gi, 'fast')
        .replace(/\b(claude-)?opus(-[0-9.-]+)?\b/gi, 'strong')
        .replace(/\b(claude-)?haiku(-[0-9.-]+)?\b/gi, 'fast'),
    );
    const reasons: string[] = [];
    if (/dev:|\/dev:/.test(prev) || SKILL_RENAMES.some(([f]) => prev.includes(f))) reasons.push('update skill names & strip dev: prefix');
    if (/Git writes/i.test(prev)) reasons.push('replace legacy Git writes: run with Mode: empowerment');
    if (/\b(sonnet|opus|haiku)\b/i.test(prev) && /\b(fast|strong)\b/.test(next)) reasons.push('map model names to fast/strong roles');
    maybeWrite(configPath, next, prev, reasons.join('; ') || 'upgrade config for v3.0.0');
  } else {
    warnings.push('No docs/agents/workflow.md or .work/config.md found (run setup-repo).');
  }

  // 2. `.gitignore` for Storage: in-repo
  const gitignorePath = join(root, '.gitignore');
  if (!isPrivate && existsSync(join(root, 'docs/agents/workflow.md'))) {
    const prev = existsSync(gitignorePath) ? readFileSync(gitignorePath, 'utf8') : '';
    const hasProofIgnore = prev.split(/\r?\n/).some((l) => l.trim() === '.work/proof/' || l.trim() === '.work/proof');
    if (!hasProofIgnore) {
      const next = prev ? `${prev.replace(/\n*$/, '\n')}.work/proof/\n` : '.work/proof/\n';
      maybeWrite(gitignorePath, next, prev, 'add .work/proof/ to .gitignore');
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

      maybeWrite(t.file, next, prev, reasons.join('; '));

      // Pin GC-proof snapshot ref for open tickets with an existing git tree SHA.
      const meta = metaBlock(next);
      const reviewed = header(meta, 'Reviewed');
      const isOpen = t.status === 'in-progress' || t.status === 'in-review';
      if (isGit && isOpen && /^[0-9a-f]{40,64}$/.test(reviewed) && gitOk(root, 'cat-file', '-e', `${reviewed}^{tree}`)) {
        const ref = `refs/work/snapshots/${safeRefPart(t.id)}`;
        pinnedRefs.push(`${t.id} -> ${ref} (${reviewed.slice(0, 7)})`);
        if (apply) gitOk(root, 'update-ref', ref, reviewed);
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

  return { changes, warnings, pinnedRefs, applied: apply };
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
  const rest = args.filter((a) => a !== '--apply' && a !== '--dry-run');
  if (rest.some((a) => a.startsWith('-')) || rest.length > 1) {
    console.error('migrate-v3: usage: node migrate-v3.mts [repo root] [--apply | --dry-run] [--work <dir>]');
    process.exit(1);
  }
  const root = rest[0] ?? '.';
  const report = migrateV3(root, { apply, workDir });
  const mode = apply ? 'APPLIED' : 'DRY-RUN';
  console.log(`migrate-v3 (${mode}): ${report.changes.length} file edit(s), ${report.pinnedRefs.length} snapshot ref(s), ${report.warnings.length} warning(s)`);
  for (const c of report.changes) console.log(`  [edit] ${c}`);
  for (const r of report.pinnedRefs) console.log(`  [pin]  ${r}`);
  for (const w of report.warnings) console.log(`  [warn] ${w}`);
  if (!apply && (report.changes.length || report.pinnedRefs.length)) {
    console.log('\nRe-run with --apply to write these changes.');
  }
}
