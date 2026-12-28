// Print where the work stands from `.work/`, so a new session loads it with one command instead of many reads.
//
//   node state.mts [work dir]                    the overview: config, git, epics, tickets, open points, next command
//   node state.mts [work dir] --ticket <ID>      the brief for one ticket: header, blockers, open criteria,
//                                                its requirement lines and the notes that bind it
//   node state.mts [work dir] --next <ID>        checks finished steps, then prints the active config, playbook to read,
//                                                and exact exit artifacts for the ticket's current `Step:`
//   node state.mts [work dir] --review-plan <ID> pins a GC-proof snapshot ref, computes required review axes/models,
//                                                diff command, prompt paths, and `.work/reviews/<ID>.md`
//   node state.mts [work dir] --check <ID>       the flow check: exits 1 and lists what the steps before `Step:` missed
//   node state.mts [work dir] --check spec       the same for the spec index: codes, statuses, open points, epics, decisions
//   node state.mts [work dir] --can-deliver <ID> the delivery gate: review, snapshot freshness, flowGaps, and proof rerun
//   node state.mts [work dir] --can-close <ID>   the recorded review alone, for a ticket whose commit exists
//   node state.mts [work dir] --snapshot [ID]    the git tree id of the code as it stands (pins ref when ID is given)
//
// `--branch <name>` with --can-deliver, --review-plan or --snapshot: refuse unless the checkout is on that branch.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { criteriaOf, headOf, isMain, isOpenCriterion, isTrackerRef, metaBlock, needsNoTicket, readFullSpecs, readTickets, stripFences, type Ticket } from '../../plan-tickets/scripts/check-tickets.mts';
import { codesIn, flowGaps, header, proofOf, section, specGaps, STEPS, stepOf, type Gap, type Note, type Step } from './flow.mts';
import { containedOf, isSpike, isTyped, modeOf, notRunReason, requiredAxes, reviewProblem, tierOf } from './review-line.mts';

export { section };

const NOTE_MAX = 320;
const OPEN = new Set(['ready', 'in-progress', 'in-review', 'waiting']);
const TABLE_HEADERS = new Set(['ID', 'Metric', 'Component', 'Epic']);

const readIf = (path: string): string => (existsSync(path) ? readFileSync(path, 'utf8') : '');
const title = (text: string): string => headOf(text).match(/^# \S+?:\s*(.*)$/m)?.[1].trim() ?? '';
const clip = (s: string, max = NOTE_MAX): string => (s.length > max ? `${s.slice(0, max)}…` : s);
const word = (s: string): RegExp => new RegExp(`(^|[^\\w.-])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-]|\\.\\d)`);
const posix = (p: string): string => p.replace(/\\/g, '/');

// Notes are append-only: the last line with an id is its current state.
// Supports both bare pipe lines and standard GFM `| D-1 | ... |` rows, and prevents erasing a `decision`/`issue` by changing its kind.
export const readNotes = (text: string): Note[] => {
  const byId = new Map<string, Note>();
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    const cells = trimmed.split('|').map((c) => c.trim());
    if (cells.length < 4 || !/^[A-Z]-\d+$/.test(cells[0])) continue;
    const prev = byId.get(cells[0]);
    const kind = (prev?.kind === 'decision' || prev?.kind === 'issue') && cells[2] !== prev.kind ? prev.kind : cells[2];
    byId.delete(cells[0]);
    const [tags, body] = cells.length === 4 ? ['', cells[3]] : [cells[3], cells.slice(4).join(' | ')];
    byId.set(cells[0], { id: cells[0], date: cells[1], kind, tags, text: body });
  }
  return [...byId.values()];
};

const noteLine = (n: Note): string => clip(`${n.id} | ${n.kind} | ${n.tags} | ${n.text}`);

// An issue is open until a fix for it is confirmed (`(confirmed)` or `(confirmed: ...)`).
export const openIssues = (notes: Note[]): Note[] =>
  notes.filter((n) => n.kind === 'issue' && !notes.some((f) => f.kind === 'fix' && word(n.id).test(f.text) && /\(confirmed(?:\s*[:)]|\))/i.test(f.text)));

type Row = { code: string; where: string; status: string };
export const readRequirements = (spec: string): Row[] => {
  const rows: Row[] = [];
  const hasHeadings = /^## /m.test(stripFences(spec));
  // Only `## Requirements` and `## Metrics` hold codes; never fall back to `## Epics` or `## Infrastructure`.
  const tables = hasHeadings
    ? [section(spec, 'Requirements'), section(spec, 'Metrics')].filter(Boolean).join('\n')
    : spec;
  for (const line of tables.split(/\r?\n/)) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 2 || TABLE_HEADERS.has(cells[0]) || /^:?-+:?$/.test(cells[0]) || /\s/.test(cells[0]) || !cells[0]) continue;
    rows.push({ code: cells[0], where: cells.slice(1, -1).join(' | '), status: cells[cells.length - 1] });
  }
  return rows;
};

// Node keeps 1 MiB of output by default, which `git ls-files` passes at some ten thousand files.
const MAX_OUTPUT = 1 << 28;

const git = (cwd: string, ...args: string[]): string => {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: MAX_OUTPUT, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

const safeRefPart = (id: string): string => id.replace(/[^A-Za-z0-9._-]/g, '_');

// The work dir as git names it: its path from the git root, also when `work` was reached through a symlink.
const workInGit = (gitRoot: string, work: string): string => {
  const full = resolve(work);
  const parent = existsSync(dirname(full)) ? realpathSync(dirname(full)) : dirname(full);
  return posix(relative(realpathSync(gitRoot), join(parent, basename(full))));
};

// The git tree of the code as it stands, new files included, the work dir left out. Undefined only outside a git repo;
// inside one, throws if files are hidden via assume-unchanged/skip-worktree, submodules are dirty, or symlinks point into work dir.
export const codeTree = (root: string, work?: string, pinId?: string): string | undefined => {
  const gitRoot = git(root, 'rev-parse', '--show-toplevel');
  const index = git(root, 'rev-parse', '--git-path', 'index');
  if (!index || !gitRoot) return undefined;

  // Lower case is assume-unchanged. `S` alone is skip-worktree: a sparse checkout sets it on every file it leaves out,
  // so it hides an edit only when the file is on disk.
  const hidden = git(gitRoot, 'ls-files', '-v', '-z').split('\0').filter((l) => /^[a-z] /.test(l) || (/^S /.test(l) && existsSync(join(gitRoot, l.slice(2)))));
  if (hidden.length) {
    throw new Error(`git cannot snapshot the code: files marked assume-unchanged or skip-worktree (${hidden.slice(0, 3).map((l) => l.slice(2)).join(', ')})`);
  }
  if (existsSync(join(gitRoot, '.gitmodules'))) {
    const dirtySubs = git(gitRoot, 'diff', '--raw', '--ignore-submodules=none').split(/\r?\n/).filter((l) => /\b160000\b/.test(l));
    if (dirtySubs.length) throw new Error('git cannot snapshot the code: a git submodule has uncommitted changes');
  }

  const relWork = work ? workInGit(gitRoot, work) : '.work';
  const excludeWork = relWork && relWork !== '.' && !relWork.startsWith('..') ? relWork : undefined;

  const dir = mkdtempSync(join(tmpdir(), 'snapshot-'));
  const copy = join(dir, 'index');
  const run = (...args: string[]): string =>
    execFileSync('git', args, { cwd: gitRoot, encoding: 'utf8', maxBuffer: MAX_OUTPUT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_INDEX_FILE: copy } }).trim();
  try {
    const real = resolve(root, index);
    if (existsSync(real)) copyFileSync(real, copy);
    run('add', '-A');
    if (excludeWork) run('rm', '-r', '-q', '-f', '--cached', '--ignore-unmatch', '--', excludeWork);
    // Reject tracked symlinks pointing into the excluded work directory.
    if (excludeWork) {
      const symlinks = run('ls-files', '-s', '-z').split('\0').filter((l) => l.startsWith('120000 '));
      for (const line of symlinks) {
        const p = line.split('\t')[1];
        if (!p) continue;
        const full = join(gitRoot, p);
        try {
          if (lstatSync(full).isSymbolicLink()) {
            const target = posix(relative(gitRoot, resolve(dirname(full), readlinkSync(full))));
            if (target === excludeWork || target.startsWith(`${excludeWork}/`)) {
              throw new Error(`git cannot snapshot the code: tracked symlink ${p} points into ${excludeWork}`);
            }
          }
        } catch (err) {
          if (err instanceof Error && err.message.startsWith('git cannot snapshot')) throw err;
        }
      }
    }
    const tree = run('write-tree');
    if (pinId) git(gitRoot, 'update-ref', `refs/work/snapshots/${safeRefPart(pinId)}`, tree);
    return tree;
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('git cannot snapshot')) throw e;
    const said = String((e as { stderr?: unknown }).stderr ?? e).trim().split('\n').filter((l) => /^(error|fatal):/.test(l));
    throw new Error(`git cannot snapshot the code: ${said.join(' ') || e}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

// A recorded review covers the code it read, not what was edited afterwards.
const snapshotProblem = (root: string, work: string, text: string): string | undefined => {
  const meta = metaBlock(text);
  const review = header(meta, 'Review');
  if (!/^(subagents: |self$)/.test(review)) return undefined;
  let now: string | undefined;
  try {
    now = codeTree(root, work);
  } catch (e) {
    return (e as Error).message;
  }
  if (!now) return undefined;
  const reviewed = header(meta, 'Reviewed');
  if (!/^[0-9a-f]{40,64}$/.test(reviewed)) return 'no **Reviewed:** line with the id `--snapshot` printed for the code the review read: review it again';
  if (reviewed === now) return undefined;
  const again = review === 'self' ? 'read that change yourself and write the new id' : 'have it read as the fix-recheck playbook of review-code says; never just replace the id';
  return `the code changed after the review. See it with \`git diff ${reviewed} ${now}\`, then ${again}. A file that is not part of the work belongs in .gitignore`;
};

const PROOF_MINUTES = 9;

// The ticket says its proof passed; run it, so a line written from memory or before the last edit is caught.
const proofProblem = (root: string, text: string): string | undefined => {
  const proof = proofOf(text);
  if (!proof || !('command' in proof)) return undefined;
  const options = { cwd: root, encoding: 'utf8', timeout: PROOF_MINUTES * 60_000, maxBuffer: 1 << 28, env: { ...process.env, NO_COLOR: '1' } } as const;
  // With `pipefail`, a red command piped into `tail` stays red.
  let run = spawnSync('bash', ['-o', 'pipefail', '-c', proof.command], options);
  if ((run.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') run = spawnSync(proof.command, { ...options, shell: true });
  if (run.status === 0 && !run.error) return undefined;
  const how = (run.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT' ? `did not finish in ${PROOF_MINUTES} minutes` : run.error ? `did not run: ${run.error.message}` : `failed (${run.signal ?? `exit ${run.status}`})`;
  const tail = `${run.stdout ?? ''}\n${run.stderr ?? ''}`.split(/\r?\n/).filter((l) => l.trim()).slice(-15).map((l) => `  ${l}`);
  return [`the proof, rerun now, ${how}: ${proof.command}`, ...tail, 'Fix the cause and correct what `## Result` claims; never swap the command for one that passes'].join('\n');
};

const configText = (root: string, work: string): string =>
  readIf(join(root, 'docs/agents/workflow.md')).trim() || readIf(join(work, 'config.md')).trim();

const configValue = (text: string, name: string): string =>
  text.match(new RegExp(`\\*\\*${name}:?\\*\\*:?\\s*\`([^\`]+)\``))?.[1]
  ?? text.match(new RegExp(`\\*\\*${name}(?::\\*\\*|\\*\\*[ \\t]*:)[ \\t]*([^\\n·|]*[^\\n·| \\t\\r])`))?.[1]
  ?? 'not set';

const config = (root: string, work: string): string => {
  const text = configText(root, work);
  if (!text) return 'Config: none found (run setup-repo)';
  return `Config: Mode ${modeOf(text) ?? 'not set'} · Delivery ${configValue(text, 'Delivery')} · Storage ${configValue(text, 'Storage')}`;
};

// The code compared is that of the checkout holding the work dir. Work merged in another worktree must not pass on it.
export const branchProblem = (root: string, branch: string | undefined): string | undefined => {
  if (branch === undefined) return undefined;
  const on = git(root, 'symbolic-ref', '--short', 'HEAD') || 'no branch';
  return on === branch ? undefined : `${root} is on ${on}, not on ${branch}: check out ${branch} there, so the code compared is the code delivered`;
};

// The first marker in a status cell decides it, so "✅ D-3 (was ⚠️)" counts as decided.
const marker = (status: string): string => status.match(/✅|⚠️|❌/)?.[0] ?? '';

const blockersOf = (t: Ticket, byId: Map<string, Ticket>): string[] =>
  t.blockedBy.filter((b) => (byId.has(b) || !isTrackerRef(b)) && byId.get(b)?.status !== 'done' && byId.get(b)?.status !== 'dropped');

// Blockers only the tracker knows about. They cannot be read here, so they are named instead of blocking for good.
const trackerBlockers = (t: Ticket, byId: Map<string, Ticket>): string[] => t.blockedBy.filter((b) => isTrackerRef(b) && !byId.has(b));

const BRANCH_STATUSES = ['in-progress', 'in-review', 'done'];
type Elsewhere = { status: string; branch: string };

// With `in-repo` storage and one branch per ticket, a delivered ticket still says `ready` on every other branch until its PR
// is merged. So read the status each unmerged branch records, and take the furthest one.
const statusOnBranches = (root: string, work: string, tickets: Ticket[]): Map<string, Elsewhere> => {
  const out = new Map<string, Elsewhere>();
  const gitRoot = git(root, 'rev-parse', '--show-toplevel');
  if (!gitRoot || !tickets.length) return out;
  const refs = git(gitRoot, 'for-each-ref', '--no-merged', 'HEAD', '--sort=-committerdate', '--count=50', '--format=%(refname)', 'refs/heads', 'refs/remotes').split('\n').filter(Boolean);
  if (!refs.length) return out;
  const dir = `${workInGit(gitRoot, work)}/tickets`;
  const byPath = new Map(tickets.map((t) => [`${dir}/${posix(relative(join(work, 'tickets'), t.file))}`, t]));
  for (const line of git(gitRoot, 'grep', '-z', '-E', '^\\*\\*Status:\\*\\*', ...refs, '--', dir).split('\n')) {
    const [where, text] = line.split('\0');
    if (text === undefined) continue;
    const at = where.indexOf(':');
    const ticket = byPath.get(where.slice(at + 1));
    const status = text.replace(/^\*\*Status:\*\*/, '').trim();
    const rank = BRANCH_STATUSES.indexOf(status);
    if (!ticket || ticket.status === 'dropped' || rank <= BRANCH_STATUSES.indexOf(ticket.status) || rank <= BRANCH_STATUSES.indexOf(out.get(ticket.id)?.status ?? '')) continue;
    out.set(ticket.id, { status, branch: where.slice(0, at).replace(/^refs\/(?:heads|remotes)\//, '') });
  }
  return out;
};

const label = (t: Ticket, root: string): string => `${t.id} ${title(readFileSync(t.file, 'utf8'))} (${relative(root, t.file)})`;

type Halt = { id: string; reason: string };
// Every Markdown file counts (following symlinks safely), also one whose name `readTickets` does not accept.
const haltedIn = (work: string, tickets: Ticket[]): Halt[] => {
  const dir = join(work, 'tickets');
  if (!existsSync(dir)) return [];
  const byFile = new Map(tickets.map((t) => [t.file, t.id]));
  const entries = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.md')).sort();
  const out: Halt[] = [];
  for (const rel of entries) {
    const file = join(dir, rel);
    try {
      if (!statSync(file).isFile()) continue;
    } catch {
      continue;
    }
    const text = readFileSync(file, 'utf8');
    const reason = /^dropped\b/.test(header(metaBlock(text), 'Status')) ? undefined : notRunReason(text);
    if (reason) out.push({ id: byFile.get(file) ?? basename(file, '.md'), reason });
  }
  return out;
};
const stopLine = (halted: Halt[]): string =>
  `stopped: ${halted.map((h) => `the review of ${h.id} did not run (${h.reason})`).join('; ')}. The user decides: fix the cause and run review-code ${halted[0].id}, or waive it`;

// implement-epic merges tickets into an integration branch long before they are reviewed. Until the run writes `Finished:`
// (or its tickets are all closed), the next move belongs to the run. Returns the tickets the unfinished run names.
const unfinishedRun = (work: string, tickets: Ticket[]): Ticket[] | undefined => {
  const run = readIf(join(work, 'plans', 'epic-run.md'));
  if (!run || /^[\s*-]*Finished\**:/im.test(run)) return undefined;
  const named = tickets.filter((t) => new RegExp(`(?<![A-Za-z0-9])${t.id}(?![0-9])`).test(run));
  return named.length && named.every((t) => t.status === 'done' || t.status === 'dropped') ? undefined : named;
};

const NAME_RULE = 'name it <ID>-<slug>.md with an id like T-4, or GH-12 for GitHub issue 12 (GL-12 on GitLab), and a lowercase slug';

// The requirement lines of the spec index, then the stories of any full spec it does not already hold.
const requirementRows = (work: string): Row[] => {
  const rows = readRequirements(readIf(join(work, 'spec-index.md')));
  const seen = new Set(rows.map((r) => r.code));
  return [...rows, ...readFullSpecs(work).stories.filter((s) => !seen.has(s.code)).map((s) => ({ code: s.code, where: clip(s.text), status: s.status }))];
};

export const overview = (work: string): string => {
  const root = dirname(resolve(work));
  const out: string[] = [config(root, work)];
  const branch = git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
  if (branch) {
    const dirty = git(root, 'status', '--short').split('\n').filter(Boolean);
    out.push(`Git: ${branch} · ${dirty.length} uncommitted${dirty.length ? ` (${dirty.slice(0, 4).map((l) => l.trim()).join(', ')}${dirty.length > 4 ? ', …' : ''})` : ''} · last ${git(root, 'log', '-1', '--format=%h %s') || 'no commit'}`);
  }

  const ticketsDir = join(work, 'tickets');
  const { tickets, misnamed } = existsSync(ticketsDir) ? readTickets(ticketsDir) : { tickets: [], misnamed: [] };
  const byId = new Map(tickets.map((t) => [t.id, t]));
  const count = new Map<string, number>();
  for (const t of tickets) count.set(t.status, (count.get(t.status) ?? 0) + 1);
  out.push(`Tickets: ${tickets.length ? [...count].map(([s, n]) => `${n} ${s}`).join(', ') : 'none cut'}`);

  const spec = readIf(join(work, 'spec-index.md'));
  const epics = section(spec, 'Epics');
  if (epics) out.push('', 'Epics:', epics);

  const list = (name: string, rows: string[]): void => { if (rows.length) out.push('', `${name}:`, ...rows.map((r) => `- ${r}`)); };
  const elsewhere = statusOnBranches(root, work, tickets);
  const active = tickets.filter((t) => t.status === 'in-progress' && !elsewhere.has(t.id));
  const inReview = tickets.filter((t) => t.status === 'in-review' && !elsewhere.has(t.id));
  const run = unfinishedRun(work, tickets);
  const notes = readNotes(readIf(join(work, 'notes.md')));
  const gaps = (t: Ticket, text: string): string => {
    const n = flowGaps({ text, id: t.id, epic: t.epic, notes, upTo: stepOf(text) ?? 'identify' }).length;
    return n ? ` · missing in finished steps: ${n} (--check ${t.id})` : '';
  };
  const working = (t: Ticket): string => {
    const text = readFileSync(t.file, 'utf8');
    const open = criteriaOf(text).filter(isOpenCriterion).length;
    return `${label(t, root)} · ${t.status} · Step: ${header(metaBlock(text), 'Step') || 'none'} · ${open}/${t.criteria} criteria open${gaps(t, text)}`;
  };
  list('In progress', active.map(working));
  list('In review, close once the commit is merged', inReview.map(working));
  const ready = tickets.filter((t) => t.status === 'ready' && !elsewhere.has(t.id));
  // A ticket that also waits on a tracker issue comes after those that wait on nothing.
  const unblocked = ready.filter((t) => blockersOf(t, byId).length === 0);
  const frontier = [...unblocked.filter((t) => !trackerBlockers(t, byId).length), ...unblocked.filter((t) => trackerBlockers(t, byId).length)];
  const verifyFirst = (t: Ticket): string => (trackerBlockers(t, byId).length ? ` · first check on the tracker that ${trackerBlockers(t, byId).join(', ')} is closed` : '');
  list('On another branch, do not start again', tickets.filter((t) => elsewhere.has(t.id)).map((t) => `${label(t, root)} · ${elsewhere.get(t.id)!.status} on ${elsewhere.get(t.id)!.branch}`));
  list('Ready', frontier.map((t) => `${label(t, root)}${verifyFirst(t)}`));
  list('Blocked', ready.filter((t) => blockersOf(t, byId).length).map((t) => `${t.id} by ${blockersOf(t, byId).map((b) => `${b} (${byId.get(b)?.status ?? 'no file'})`).join(', ')}`));
  list('Waiting on an outside answer', tickets.filter((t) => t.status === 'waiting').map((t) => label(t, root)));

  const full = readFullSpecs(work);
  const rows = requirementRows(work);
  // Spikes do not satisfy requirement coverage; metrics (`M<n>`) are verified by benchmarks, not cut into tickets.
  const ticketed = new Set(tickets.filter((t) => t.status !== 'dropped' && t.type !== 'spike').flatMap((t) => t.requirements));
  // With a real tracker the tickets are issues, not files: an epic line marked cut that names one covers its requirements.
  const dropped = new Set(tickets.filter((t) => t.status === 'dropped').flatMap((t) => t.requirements));
  for (const line of epics.split('\n')) {
    if (!/\bcut\b/i.test(line) || /\bnot cut\b/i.test(line) || !/#\d+\b|\b(?!ADR-)[A-Z]{2,}-\d+\b/.test(line)) continue;
    for (const code of codesIn(line)) if (!dropped.has(code)) ticketed.add(code);
  }
  const uncut = rows.filter((r) => /^R\d+\.\d+$/.test(r.code) && marker(r.status) === '✅' && !needsNoTicket(r.status) && !ticketed.has(r.code)).map((r) => r.code);
  if (uncut.length) out.push('', `Decided, no ticket yet: ${uncut.join(' ')}`);
  list('Open requirements', rows.filter((r) => marker(r.status) !== '✅' && marker(r.status) !== '').map((r) => `${r.code} ${r.status}: ${r.where}`));
  const points = section(spec, 'Open points').split('\n').filter((l) => /⚠️|❌/.test(l)).map((l) => l.replace(/^[-*]\s*/, '')).concat(full.points);
  const known = new Set(rows.map((r) => r.code));
  const uncutEpics = epics.split('\n').filter((l) => /\bnot cut\b/i.test(l) && !/waits on/i.test(l) && !(l.match(/\bR\d+\.\d+\b/g) ?? []).some((c) => known.has(c)));
  list('Open points', points);

  list('Open issues', openIssues(notes).map(noteLine));
  list('Last notes', notes.slice(-5).map(noteLine));

  const wrong: string[] = misnamed.map((f) => `${relative(root, f)} is not read as a ticket: ${NAME_RULE}`);
  const unreviewed: string[] = [];
  const typed: string[] = [];
  const mode = modeOf(configText(root, work));
  if (active.length > 1) wrong.push(`${active.length} tickets are in progress at once: ${active.map((t) => t.id).join(', ')}`);
  for (const t of tickets) {
    if (t.status === 'done') {
      const open = t.blockedBy.filter((b) => OPEN.has(byId.get(b)?.status ?? ''));
      if (open.length) wrong.push(`${t.id} is done but its blocker ${open.join(', ')} is not`);
      const text = readFileSync(t.file, 'utf8');
      const res = section(text, 'Result');
      if (t.type !== 'spike' && !/\bVERIFIED\b/.test(res.replace(/NOT VERIFIED/g, ''))) wrong.push(`${t.id} is done but its Result has no VERIFIED verdict`);
    }
    if (t.status === 'done' || t.status === 'in-review') {
      const text = readFileSync(t.file, 'utf8');
      const isFull = tierOf(text) === 'full' || /^[\s*`-]*Tier:[\s*`]*full\b/m.test(section(text, 'Test plan'));
      if (isTyped(text) && mode !== 'empowerment') typed.push(t.id);
      // The epic reviews its merged tickets together, after the last wave.
      else if (isFull && !(t.status === 'in-review' && run?.includes(t)) && !notRunReason(text) && reviewProblem({ text, mode })) unreviewed.push(t.id);
    }
    const rawHashBlockers = t.blockedBy.filter((b) => b.startsWith('#'));
    if (rawHashBlockers.length && t.status === 'ready') {
      wrong.push(`${t.id} lists raw tracker blocker ${rawHashBlockers.join(', ')} (write it as GH-<n> or GL-<n>, and check on the tracker that it is closed before starting)`);
    }
  }
  if (unreviewed.length) {
    wrong.push(
      `tier full, in-review or done with no recorded subagent review: ${unreviewed.join(', ')} (expected "**Review:** subagents: Standards, Spec, Impact, Adversary" or "Standards, Spec, Adversary" when Contained: yes)`,
    );
  }
  list('Your review, not done yet', typed.map((id) => `review-code ${id}`));
  list('Looks wrong', wrong);

  const halted = haltedIn(work, tickets);
  const next = halted.length ? stopLine(halted)
    : run ? `implement-epic (an epic run is unfinished: ${relative(root, join(work, 'plans', 'epic-run.md'))})`
    : active[0] ? `implement-ticket ${active[0].id} (resume at Step: ${header(metaBlock(readFileSync(active[0].file, 'utf8')), 'Step') || 'none'})`
    : frontier[0] ? `implement-ticket ${frontier[0].id}${verifyFirst(frontier[0]).replace(/^ · (.*)$/, ' ($1)')}`
    : inReview[0] ? `implement-ticket ${inReview[0].id} (in review: close it once its commit is merged)`
    : uncut.length ? 'plan-tickets (decided requirements have no ticket)'
    : uncutEpics.length ? 'plan-tickets (an epic is not cut yet)'
    : points.length ? 'nothing left to work: what remains waits on the open points above, each owed by the person it names'
    : elsewhere.size ? `nothing to start here: ${[...elsewhere].map(([id, e]) => `${id} is ${e.status} on ${e.branch}`).join(', ')}`
    : tickets.length ? 'nothing left to work' : 'plan-spec or plan-tickets';
  out.push('', `Next: ${next}`);
  return out.join('\n');
};

export const brief = (work: string, id: string): string | undefined => {
  const root = dirname(resolve(work));
  const ticketsDir = join(work, 'tickets');
  const tickets = existsSync(ticketsDir) ? readTickets(ticketsDir).tickets : [];
  const t = tickets.find((x) => x.id.toLowerCase() === id.toLowerCase());
  if (!t) return undefined;
  const byId = new Map(tickets.map((x) => [x.id, x]));
  const text = readFileSync(t.file, 'utf8');
  const meta = metaBlock(text);
  const head = headOf(text);
  const out: string[] = [`# ${t.id}: ${title(text)}`, `File: ${relative(root, t.file)} · Epic: ${t.epic}`];
  const halted = haltedIn(work, tickets);
  if (halted.length) out.push(`STOP: work is ${stopLine(halted)}`);
  const other = statusOnBranches(root, work, tickets).get(t.id);
  if (other) out.push(`STOP: ${t.id} is already ${other.status} on ${other.branch}. Work on that branch, or wait for its merge; do not build it again here`);
  for (const h of ['Type', 'Parent', 'Tracker', 'Requirements', 'Status', 'Step', 'Base', 'Baseline', 'New infrastructure', 'Files', 'Proof', 'Tier', 'Contained', 'Review', 'Reviewed']) {
    const v = header(meta, h);
    if (v) out.push(`${h}: ${v}`);
  }
  out.push(`Blocked by: ${t.blockedBy.length ? t.blockedBy.map((b) => `${b} (${byId.get(b)?.status ?? (isTrackerRef(b) ? 'on the tracker: check that it is closed' : 'no file')})`).join(', ') : 'nothing'}`);
  const what = head.match(/^\*\*What to build:\*\*[ \t]*(.*)$/m)?.[1];
  if (what) out.push('', `What to build: ${what}`);
  const criteria = criteriaOf(text);
  if (criteria.length) out.push('', `Criteria (${criteria.filter(isOpenCriterion).length} open of ${criteria.length}):`, ...criteria);

  const rows = requirementRows(work).filter((r) => t.requirements.includes(r.code));
  if (rows.length) out.push('', 'Requirements (spec):', ...rows.map((r) => `- ${r.code} ${r.status}: ${r.where}`));

  const keys = [t.id, ...t.requirements].map(word);
  const notes = readNotes(readIf(join(work, 'notes.md')));
  const bound = notes.filter((n) => keys.some((k) => k.test(n.tags) || k.test(n.text)) || n.tags.includes(`epic:${t.epic}`));
  const wide = notes.filter((n) => !bound.includes(n) && /\b(gotcha|convention|structure)\b/.test(n.tags));
  if (bound.length) out.push('', 'Notes for this ticket:', ...bound.map((n) => `- ${noteLine(n)}`));
  if (wide.length) out.push('', 'Repo facts:', ...wide.map((n) => `- ${noteLine(n)}`));

  const result = section(text, 'Result');
  if (result && t.status !== 'done') out.push('', 'Result so far:', ...result.split('\n').slice(-15));
  return out.join('\n');
};

const oneTicket = (work: string, id: string | undefined): { ticket: Ticket; tickets: Ticket[] } | { problem: string } => {
  const dir = join(work, 'tickets');
  const { tickets, misnamed } = existsSync(dir) ? readTickets(dir) : { tickets: [], misnamed: [] };
  const found = tickets.filter((t) => t.id.toLowerCase() === id?.toLowerCase());
  if (!found.length) return { problem: `no ticket file${misnamed.length ? `. Not read as tickets: ${misnamed.join(', ')}; ${NAME_RULE}` : ''}` };
  if (found.length > 1) return { problem: `${found.length} tickets have this id: ${found.map((t) => t.file).join(', ')}` };
  return { ticket: found[0], tickets };
};

const gapLine = ({ step, problem }: Gap): string => `[${step}] ${problem}`;

export const checkProblems = (work: string, id: string): string[] => {
  const root = dirname(resolve(work));
  const notes = readNotes(readIf(join(work, 'notes.md')));
  if (id.toLowerCase() === 'spec') return specGaps({ index: readIf(join(work, 'spec-index.md')), rows: requirementRows(work), notes });
  const one = oneTicket(work, id);
  if ('problem' in one) return [one.problem];
  const halted = haltedIn(work, one.tickets);
  if (halted.length) return [stopLine(halted)];
  const text = readFileSync(one.ticket.file, 'utf8');
  const step = stepOf(text);
  if (!step) return [`**Step:** is "${header(metaBlock(text), 'Step')}": write the step you are about to do, one of ${STEPS.join(', ')}`];
  const out = flowGaps({ text, id: one.ticket.id, epic: one.ticket.epic, notes, upTo: step }).map(gapLine);
  if (STEPS.indexOf(step) > STEPS.indexOf('review') && tierOf(text)) {
    const review = reviewProblem({ text, mode: modeOf(configText(root, work)) }) ?? (step === 'deliver' ? snapshotProblem(root, work, text) : undefined);
    if (review) out.push(gapLine({ step: 'review', problem: review }));
  }
  return out;
};

const STEP_HINTS: Record<Step, { playbook: string; exit: string[] }> = {
  identify: { playbook: 'playbooks/intake-resume.md (only if importing/resuming)', exit: ['Replace template placeholders in header and criteria'] },
  orient: { playbook: 'playbooks/standard-ticket.md', exit: ['Confirm Files:, existing code/callers, and relevant notes'] },
  'fill gaps': { playbook: 'playbooks/standard-ticket.md', exit: ['Resolve blocking spikes/choices; sign every D-n in .work/notes.md with By:'] },
  'plan proof': { playbook: 'test-plan skill', exit: ['**Tier:** check|light|full', '**Contained:** yes|no: <evidence>', '## Test plan (Seams, Baseline, table rows)'] },
  build: { playbook: 'playbooks/check-tier.md (check) or playbooks/standard-ticket.md (light/full)', exit: ['**Base:** <short SHA>', '**Baseline:** (light/full)', 'Tick all - [x] criteria', '## Result: Proof: `<cmd>` -> <output> and Able to fail: (light/full)'] },
  review: { playbook: 'references/review-self.md (check/light) or review-code skill (full)', exit: ['Tier recheck: (check/light)', '**Review:** + **Reviewed:** (snapshot)', 'Findings: <n> act on, <n> fixed, <n> kept (subagents)'] },
  deliver: { playbook: 'references/deliver.md', exit: ['## Result: Goal:, Verdict: VERIFIED, Applied:', 'Pass state.mts --can-deliver <ID> before commit/PR'] },
  close: { playbook: 'references/deliver.md', exit: ['Pass state.mts --can-close <ID>', 'Set Status: done and update spec-index.md'] },
};

// Prints current step, config, playbook pointer, and required exit artifacts after verifying all prior steps.
export const nextStep = (work: string, id: string): { ok: true; text: string } | { ok: false; problems: string[] } => {
  const problems = checkProblems(work, id);
  if (problems.length) return { ok: false, problems };
  const one = oneTicket(work, id);
  if ('problem' in one) return { ok: false, problems: [one.problem] };
  const root = dirname(resolve(work));
  const text = readFileSync(one.ticket.file, 'utf8');
  const step = stepOf(text)!;
  const tier = tierOf(text) ?? 'unset';
  const hint = STEP_HINTS[step];
  const lines = [
    `Ticket: ${one.ticket.id} (${relative(root, one.ticket.file)})`,
    config(root, work),
    `Step: ${step} · Tier: ${tier} · Contained: ${header(metaBlock(text), 'Contained') || 'unset'}`,
    `Read: ${hint.playbook}`,
    'Exit artifacts before advancing:',
    ...hint.exit.map((e) => `  - ${e}`),
  ];
  const warning = step === 'review' || step === 'deliver' ? sensitiveWarning(root, work, text) : undefined;
  if (warning) lines.push(warning);
  return { ok: true, text: lines.join('\n') };
};

// Noise shield: files that never warrant a sensitive-path escalation warning in Tier check/light.
const IGNORED_SENSITIVE_PATHS: RegExp[] = [
  /^\.work\//i,
  /(?:^|\/)(?:docs?|documentation|changelog|adr|rfcs?)\//i,
  /\.(?:md|mdx|txt|rst|adoc|map)$/i,
  /(?:^|\/)(?:README|CHANGELOG|LICENSE|CREDITS)(?:\.[^/]+)?$/i,
  /(?:^|\/)(?:__tests__|__mocks__|__fixtures__|tests?|specs?|fixtures?|mocks?|e2e|\.storybook|stories)\//i,
  /\.(?:test|spec|e2e|cy|stories|mock|fixture|snap)\.[^/]+$/i,
  /\.(?:css|scss|sass|less|styl|pcss|svg|png|jpe?g|gif|webp|ico|woff2?|ttf|eot)$/i,
  /(?:^|\/)design[-_]?tokens?\.(?:json|ya?ml|[cm]?[jt]s|css)$/i,
  /(?:^|\/)(?:vite|vitest|jest|playwright|cypress|webpack|rollup|tsup|esbuild|tailwind|postcss|eslint|prettier|stylelint)\.config\.[^/]+$/i,
  /(?:^|\/)tsconfig(?:\.[^/]+)?\.json$/i,
  /(?:^|\/)\.env\.(?:example|sample|template|defaults)$/i,
  /(?:^|\/)(?:package-lock\.json|pnpm-lock\.ya?ml|yarn\.lock|go\.sum|Cargo\.lock|Gemfile\.lock|poetry\.lock)$|\.lock$/i,
];

const seg = (terms: string[]): RegExp =>
  new RegExp(`(?<![a-z0-9])(?:${terms.join('|')})(?![a-z0-9])`, 'i');

const SENSITIVE_PATH_RULES: Array<{ category: string; pattern: RegExp }> = [
  {
    category: 'auth/access',
    pattern: seg([
      'auth', 'authn', 'authz', 'authenticat\\w*', 'authoriz\\w*', 'oauth2?', 'oidc', 'saml', 'sso', 'jwt',
      'rbac', 'acl', 'rls', 'iam', 'csrf', 'cors', 'permissions?', 'webhooks?',
      '(?:access|refresh|auth|bearer|session|id)[-_]?tokens?', 'passwords?',
      '(?:auth|cookie|login|jwt)[-_]?sessions?',
      'sessions?[-_](?:store|manager|verify|cookie)',
      '(?:rls|iam|access|security|authz)[-_]?polic(?:y|ies)',
    ]),
  },
  {
    category: 'crypto/secrets',
    pattern: new RegExp(
      [
        seg([
          'crypto', 'cipher', 'encrypt(?:ion)?', 'decrypt(?:ion)?', 'hmac',
          'kms', 'keystore', 'vault', 'secrets?', 'credentials?',
          '(?:private|signing|api|ssh|pgp|gpg|encryption)[-_]?keys?',
        ]).source,
        /\.(?:pem|p12|pfx|jks|keystore)$/.source,
        /(?:^|\/)\.env(?:\.[^/]+)?$/.source,
      ].join('|'),
      'i',
    ),
  },
  {
    category: 'payment/billing',
    pattern: seg([
      'payments?', 'billing', 'checkout', 'invoices?', 'ledger',
      'payouts?', 'refunds?', 'stripe', 'subscriptions?', 'escrow',
    ]),
  },
  {
    category: 'db/migration',
    pattern: new RegExp(
      [
        seg([
          'db', 'database', 'sql', 'migrations?', 'backfills?',
          'prisma', 'drizzle', 'typeorm', 'knex', 'sequelize', 'alembic',
        ]).source,
        /\.sql$/.source,
        /(?:^|\/)schema\.(?:prisma|sql)$/.source,
      ].join('|'),
      'i',
    ),
  },
  {
    category: 'concurrency/async',
    pattern: seg([
      'outbox', 'dlq', 'idempoten\\w*', 'circuit[-_]?breaker',
      'rate[-_]?limit\\w*', 'distributed[-_]?lock',
    ]),
  },
  {
    category: 'infra/ci',
    pattern: /(?:^|\/)(?:\.github\/workflows|terraform|k8s|helm)\/|(?:^|\/)(?:\.gitlab-ci\.ya?ml|Dockerfile)$|\.tf$/i,
  },
];

// `userAuth.ts` and `OAuthClient.ts` name the same things as `user-auth.ts` and `oauth-client.ts`, so test each spelling.
const spellings = (path: string): string[] => {
  const words = path.replace(/([a-z0-9])([A-Z])/g, '$1-$2');
  return [path, words, words.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')];
};

export const sensitivePathWarnings = (paths: string[]): Array<{ path: string; categories: string[] }> =>
  paths
    .map(posix)
    .filter((p) => p && !IGNORED_SENSITIVE_PATHS.some((re) => re.test(p)))
    .flatMap((p) => {
      const categories = SENSITIVE_PATH_RULES.filter((r) => spellings(p).some((s) => r.pattern.test(s))).map((r) => r.category);
      return categories.length ? [{ path: p, categories }] : [];
    });

const baseOf = (root: string, text: string): string | undefined => {
  const base = header(metaBlock(text), 'Base').replace(/`/g, '').match(/^[0-9a-f]{7,64}\b/)?.[0];
  return base && git(root, 'rev-parse', '--verify', '--quiet', `${base}^{commit}`) ? base : undefined;
};

// Pathspecs start at the git root: the snapshot covers the whole repo, also when the work dir sits in one package of it.
const quote = (s: string): string => `'${s.replace(/'/g, `'\\''`)}'`;
const codeOnly = (root: string, work: string): string[] => {
  const dir = workInGit(git(root, 'rev-parse', '--show-toplevel'), work);
  return [':(top)', ...(dir.startsWith('..') ? [] : [`:(top,exclude)${dir}`])];
};
const LOCKFILES = ['*-lock.json', '*pnpm-lock.yaml', '*.lock', '*go.sum'];

// A `check` or `light` ticket whose diff touches auth, money or stored data was probably planned too low.
const sensitiveWarning = (root: string, work: string, text: string, tree?: string): string | undefined => {
  const tier = tierOf(text);
  const base = baseOf(root, text);
  if (!tier || tier === 'full' || !base) return undefined;
  let now = tree;
  try {
    now ??= codeTree(root, work);
  } catch {
    return undefined;
  }
  if (!now) return undefined;
  const changed = git(root, 'diff', '--name-only', '-z', base, now, '--', ...codeOnly(root, work)).split('\0').filter(Boolean);
  const hits = sensitivePathWarnings(changed);
  return hits.length
    ? `Warning: Tier ${tier} touches sensitive paths (${hits.map((s) => `${s.path} [${s.categories.join(', ')}]`).join('; ')}) — verify if Tier: full is needed`
    : undefined;
};

// Computes deterministic review plan: pins snapshot ref, lists required axes, diff command, prompt paths, and findings file.
export const reviewPlan = (work: string, id: string, branch?: string): { ok: true; text: string } | { ok: false; error: string } => {
  const one = oneTicket(work, id);
  if ('problem' in one) return { ok: false, error: one.problem };
  const root = dirname(resolve(work));
  const elsewhere = branchProblem(root, branch);
  if (elsewhere) return { ok: false, error: elsewhere };
  const text = readFileSync(one.ticket.file, 'utf8');
  const meta = metaBlock(text);
  const tier = tierOf(text) ?? 'full';
  const contained = containedOf(text);
  const axes = requiredAxes({ tier, contained });
  const adversaries = tier === 'full' ? (contained ? 1 : 2) : 0;
  const written = header(meta, 'Base');
  if (!written) return { ok: false, error: `${one.ticket.id}: **Base:** is empty (record the base commit before running --review-plan)` };
  const base = baseOf(root, text);
  if (!base) return { ok: false, error: `${one.ticket.id}: **Base:** is "${written}", which is not a commit of this repository` };
  let snapshot: string | undefined;
  try {
    snapshot = codeTree(root, work, one.ticket.id);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (!snapshot) return { ok: false, error: 'no snapshot: this is not a git repository' };
  const skillsRoot = resolve(import.meta.dirname, '../..');
  const reviewRefs = join(skillsRoot, 'review-code/references');
  const paths = [...codeOnly(root, work), ...LOCKFILES.map((p) => `:(top,exclude)${p}`)].map(quote).join(' ');
  const cfg = configText(root, work);
  const lines = [
    `Ticket: ${one.ticket.id} (${relative(root, one.ticket.file)})`,
    `Tier: ${tier} · Contained: ${contained ? 'yes' : 'no'}`,
    `Axes: ${axes.join(', ')} · Adversaries: ${adversaries}`,
    `Snapshot: ${snapshot} (pinned at refs/work/snapshots/${safeRefPart(one.ticket.id)})`,
    `Base: ${base}`,
    `DiffCmd: git diff ${base} ${snapshot} -- ${paths}`,
    `FindingsFile: ${posix(join(relative(root, resolve(work)) || '.work', 'reviews', `${one.ticket.id}.md`))}`,
    `Subagents: ${configValue(cfg, 'Subagents')} · Models: ${configValue(cfg, 'Models')}`,
    `PromptsDir: ${reviewRefs}`,
    `WorkerContract: ${join(reviewRefs, 'worker.md')}`,
  ];
  const lockfiles = ['--', ...LOCKFILES.map((p) => `:(top)${p}`)];
  const lockStat = git(root, 'diff', '--stat', base, snapshot, ...lockfiles);
  if (lockStat) lines.push(`LockfilesChanged: ${lockStat.split(/\r?\n/).pop()?.trim()} (left out of DiffCmd; read with: git diff ${base} ${snapshot} ${lockfiles.map((p) => (p === '--' ? p : quote(p))).join(' ')})`);
  const warning = sensitiveWarning(root, work, text, snapshot);
  if (warning) lines.push(warning);
  return { ok: true, text: lines.join('\n') };
};

export const deliveryProblem = (work: string, id: string | undefined, { closing = false, branch }: { closing?: boolean; branch?: string } = {}): string | undefined => {
  const one = oneTicket(work, id);
  if ('problem' in one) return one.problem;
  const { ticket, tickets } = one;
  const halted = haltedIn(work, tickets);
  if (halted.length) return stopLine(halted);
  const root = dirname(resolve(work));
  const elsewhere = branchProblem(root, branch);
  if (elsewhere) return elsewhere;
  const text = readFileSync(ticket.file, 'utf8');
  const review = reviewProblem({ text, mode: modeOf(configText(root, work)), closing });
  if (review) return review;
  // The report is checked at delivery. A ticket already delivered, also one from v2 that never had a report, may close without it.
  if (!closing && header(metaBlock(text), 'Review').startsWith('subagents: ')) {
    const reviewFile = join(work, 'reviews', `${ticket.id}.md`);
    const shown = posix(join(relative(root, resolve(work)) || '.work', 'reviews', `${ticket.id}.md`));
    const reviewed = header(metaBlock(text), 'Reviewed');
    if (!existsSync(reviewFile)) return `review artifact missing: expected ${shown} (run review-code to write it)`;
    if (/^[0-9a-f]{40,64}$/.test(reviewed) && !readFileSync(reviewFile, 'utf8').includes(reviewed.slice(0, 7)))
      return `${shown} does not name the reviewed snapshot ${reviewed.slice(0, 7)}: it is empty or from another review. The Judge of review-code writes it, with its **Snapshot:** line`;
  }
  if (closing) {
    git(root, 'update-ref', '-d', `refs/work/snapshots/${safeRefPart(ticket.id)}`);
    return undefined;
  }
  const stale = snapshotProblem(root, work, text);
  if (stale) return stale;
  const gaps = flowGaps({ text, id: ticket.id, epic: ticket.epic, notes: readNotes(readIf(join(work, 'notes.md'))), upTo: 'close' });
  if (gaps.length) return `${gaps.length} missing:\n${gaps.map((g) => `  - ${gapLine(g)}`).join('\n')}`;
  if (isSpike(text)) return undefined;
  return proofProblem(root, text) ?? snapshotProblem(root, work, text);
};

const deliveryWarning = (work: string, id: string | undefined): string | undefined => {
  const one = oneTicket(work, id);
  return 'problem' in one ? undefined : sensitiveWarning(dirname(resolve(work)), work, readFileSync(one.ticket.file, 'utf8'));
};

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const takeOpt = (name: string): { present: boolean; value: string | undefined } => {
    const i = args.indexOf(name);
    if (i === -1) return { present: false, value: undefined };
    const next = args[i + 1];
    if (next === undefined || next.startsWith('-')) {
      args.splice(i, 1);
      return { present: true, value: '' };
    }
    args.splice(i, 2);
    return { present: true, value: next };
  };
  const takeFlag = (name: string): boolean => {
    const i = args.indexOf(name);
    if (i === -1) return false;
    args.splice(i, 1);
    return true;
  };

  const branchOpt = takeOpt('--branch');
  if (branchOpt.present && !branchOpt.value) {
    console.error('state: --branch needs a branch name');
    process.exit(1);
  }
  const branch = branchOpt.present ? branchOpt.value : undefined;

  const snapFlag = takeFlag('--snapshot');
  const closeOpt = takeOpt('--can-close');
  const deliverOpt = takeOpt('--can-deliver');
  const checkOpt = takeOpt('--check');
  const ticketOpt = takeOpt('--ticket');
  const nextOpt = takeOpt('--next');
  const reviewPlanOpt = takeOpt('--review-plan');

  const actions = [snapFlag, closeOpt.present, deliverOpt.present, checkOpt.present, ticketOpt.present, nextOpt.present, reviewPlanOpt.present].filter(Boolean).length;
  if (actions > 1) {
    console.error('state: give at most one of --ticket, --next, --review-plan, --check, --can-deliver, --can-close or --snapshot');
    process.exit(1);
  }

  let pinId: string | undefined;
  let work = '.work';
  if (snapFlag && args.length === 2 && !args[0].startsWith('-') && !args[1].startsWith('-')) {
    work = args[0];
    pinId = args[1];
    args.length = 0;
  } else if (snapFlag && args.length === 1 && !existsSync(args[0]) && /^[A-Za-z][A-Za-z0-9]*-\d+$/.test(args[0])) {
    pinId = args.shift(); // `--snapshot T-4`: the id alone, with the default work dir
  } else if (args.length > 0 && !args[0].startsWith('-')) {
    work = args.shift()!;
  }
  if (args.length) {
    console.error(`state: does not understand ${args.join(' ')}; give one work dir and at most one action flag`);
    process.exit(1);
  }
  if (!existsSync(work)) {
    console.error(`state: ${work} does not exist: the repo has no recorded work`);
    process.exit(1);
  }
  if (snapFlag) {
    const elsewhere = branchProblem(dirname(resolve(work)), branch);
    if (elsewhere) {
      console.error(`state: no snapshot: ${elsewhere}`);
      process.exit(1);
    }
    let tree: string | undefined;
    try {
      tree = codeTree(dirname(resolve(work)), work, pinId);
    } catch (e) {
      console.error(`state: no snapshot: ${(e as Error).message}`);
      process.exit(1);
    }
    if (!tree) {
      console.error('state: no snapshot: this is not a git repository');
      process.exit(1);
    }
    console.log(tree);
  } else if (deliverOpt.present || closeOpt.present) {
    const [verb, id] = closeOpt.present ? ['can-close', closeOpt.value] : ['can-deliver', deliverOpt.value];
    const problem = deliveryProblem(work, id || undefined, { closing: closeOpt.present, branch });
    if (problem) {
      console.error(`${verb}: ${id || '(no id given)'}: NO: ${problem}`);
      process.exit(1);
    }
    console.log(`${verb}: ${id}: yes`);
    const warning = deliverOpt.present ? deliveryWarning(work, id) : undefined;
    if (warning) console.log(warning);
  } else if (checkOpt.present) {
    const missing = checkProblems(work, checkOpt.value ?? '');
    if (missing.length) {
      console.error(`check: ${checkOpt.value || '(no id given)'}: NOT COMPLETE, ${missing.length} missing. Supply each before going on:\n${missing.map((m) => `  - ${m}`).join('\n')}`);
      process.exit(1);
    }
    console.log(`check: ${checkOpt.value}: complete`);
  } else if (nextOpt.present) {
    const res = nextStep(work, nextOpt.value ?? '');
    if (!res.ok) {
      console.error(`next: ${nextOpt.value || '(no id given)'}: NOT READY, ${res.problems.length} missing:\n${res.problems.map((m) => `  - ${m}`).join('\n')}`);
      process.exit(1);
    }
    console.log(res.text);
  } else if (reviewPlanOpt.present) {
    const res = reviewPlan(work, reviewPlanOpt.value ?? '', branch);
    if (!res.ok) {
      console.error(`review-plan: ${reviewPlanOpt.value || '(no id given)'}: NO: ${res.error}`);
      process.exit(1);
    }
    console.log(res.text);
  } else if (ticketOpt.present) {
    const text = ticketOpt.value ? brief(work, ticketOpt.value) : undefined;
    if (!text) {
      console.error(`state: no ticket file for ${ticketOpt.value || '(no id given)'} under ${join(work, 'tickets')}`);
      process.exit(1);
    }
    console.log(text);
  } else console.log(overview(work));
}
