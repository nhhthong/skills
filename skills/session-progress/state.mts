// Print where the work stands from `.work/`, so a new session loads it with one command instead of many reads.
//
//   node state.mts [work dir]                  the overview: config, git, epics, tickets, open points, next command
//   node state.mts [work dir] --ticket <ID>    the brief for one ticket: header, blockers, open criteria,
//                                              its requirement lines and the notes that bind it
//   node state.mts [work dir] --check <ID>         the flow check: exits 1 and lists what the steps before the ticket's
//                                                  `Step:` should have left in it and have not
//   node state.mts [work dir] --check spec         the same for the spec index: codes, statuses, open points, epics, decisions
//   node state.mts [work dir] --can-deliver <ID>   the delivery gate: exits 1 when the ticket's review is missing, did not run,
//                                                  or the code changed since, when any step left a gap, or when the
//                                                  command on the `Proof:` line of `## Result`, which it reruns, fails.
//                                                  Run before a commit, push or pull request
//   node state.mts [work dir] --can-close <ID>     the recorded review alone, for a ticket whose commit exists
//   node state.mts [work dir] --snapshot       the id of the code as it stands, for the ticket's `**Reviewed:**` line
//
// `--branch <name>` with --can-deliver or --snapshot: refuse unless the checkout that holds the work dir is on that branch,
// for work built in other worktrees, whose code this command does not see.
//
// Default work dir: `.work`. Changes no file of the repo itself (a snapshot adds objects to git's store, the rerun proof does what it does); exits 1 when the work dir or the ticket is missing.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { isMain, readFullSpecs, readTickets, type Ticket } from '../plan-tickets/check-tickets.mts';
import { flowGaps, header, proofOf, section, specGaps, STEPS, stepOf, type Gap, type Note } from './flow.mts';
import { isTyped, modeOf, notRunReason, reviewProblem, tierOf } from './review-line.mts';

export { section };

const NOTE_MAX = 320;
const OPEN = new Set(['ready', 'in-progress', 'in-review', 'waiting']);

const readIf = (path: string): string => (existsSync(path) ? readFileSync(path, 'utf8') : '');
const title = (text: string): string => text.match(/^# \S+?:\s*(.*)$/m)?.[1].trim() ?? '';
const clip = (s: string, max = NOTE_MAX): string => (s.length > max ? `${s.slice(0, max)}…` : s);
const word = (s: string): RegExp => new RegExp(`(^|[^\\w.-])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-]|\\.\\d)`);

// Notes are append-only: the last line with an id is its current state.
export const readNotes = (text: string): Note[] => {
  const byId = new Map<string, Note>();
  for (const line of text.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 4 || !/^[A-Z]-\d+$/.test(cells[0])) continue;
    byId.delete(cells[0]);
    // A line one cell short (tags and text run together) is kept rather than hidden.
    const [tags, text] = cells.length === 4 ? ['', cells[3]] : [cells[3], cells.slice(4).join(' | ')];
    byId.set(cells[0], { id: cells[0], date: cells[1], kind: cells[2], tags, text });
  }
  return [...byId.values()];
};

const noteLine = (n: Note): string => clip(`${n.id} | ${n.kind} | ${n.tags} | ${n.text}`);

// An issue is open until a fix for it is confirmed.
export const openIssues = (notes: Note[]): Note[] =>
  notes.filter((n) => n.kind === 'issue' && !notes.some((f) => f.kind === 'fix' && word(n.id).test(f.text) && /\(confirmed\b/.test(f.text)));

type Row = { code: string; where: string; status: string };
export const readRequirements = (spec: string): Row[] => {
  const rows: Row[] = [];
  // Only the requirement and metric tables hold codes; an epics or infrastructure table does not.
  const tables = [section(spec, 'Requirements'), section(spec, 'Metrics')].join('\n').trim() || spec;
  for (const line of tables.split('\n')) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 2 || cells[0] === 'ID' || /^-+$/.test(cells[0]) || /\s/.test(cells[0]) || !cells[0]) continue;
    rows.push({ code: cells[0], where: cells.slice(1, -1).join(' | '), status: cells[cells.length - 1] });
  }
  return rows;
};

const git = (cwd: string, ...args: string[]): string => {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

// The git tree of the code as it stands, new files included, `.work/` left out. Undefined only outside a git repo;
// inside one, a tree that cannot be written throws, so the gate never passes on a comparison it did not make.
// It works on a copy of the index, so what the user has staged is never touched and a force-added file is seen.
export const codeTree = (root: string): string | undefined => {
  const index = git(root, 'rev-parse', '--git-path', 'index');
  if (!index) return undefined;
  const dir = mkdtempSync(join(tmpdir(), 'snapshot-'));
  const copy = join(dir, 'index');
  const run = (...args: string[]): string =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_INDEX_FILE: copy } }).trim();
  try {
    const real = resolve(root, index);
    if (existsSync(real)) copyFileSync(real, copy);
    run('add', '-A');
    run('rm', '-r', '-q', '-f', '--cached', '--ignore-unmatch', '--', '.work');
    return run('write-tree');
  } catch (e) {
    const said = String((e as { stderr?: unknown }).stderr ?? e).trim().split('\n').filter((l) => /^(error|fatal):/.test(l));
    throw new Error(`git cannot snapshot the code: ${said.join(' ') || e}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

// A recorded review covers the code it read, not what was edited afterwards.
const snapshotProblem = (root: string, text: string): string | undefined => {
  const head = text.split(/^## /m)[0];
  const review = header(head, 'Review');
  if (!/^(subagents: |self$)/.test(review)) return undefined;
  let now: string | undefined;
  try {
    now = codeTree(root);
  } catch (e) {
    return (e as Error).message;
  }
  if (!now) return undefined;
  const reviewed = header(head, 'Reviewed');
  if (!/^[0-9a-f]{40,64}$/.test(reviewed)) return 'no **Reviewed:** line with the id `--snapshot` printed for the code the review read: review it again';
  if (reviewed === now) return undefined;
  const again = review === 'self' ? 'read that change yourself and write the new id' : 'have it read as "Fixes after a review" in dev:review-code says; never just replace the id';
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
  readIf(join(root, 'docs/agents/workflow.md')) || readIf(join(work, 'config.md'));

const config = (root: string, work: string): string => {
  const text = configText(root, work);
  if (!text) return 'Config: none found (run /dev:setup-repo)';
  const value = (name: string): string => text.match(new RegExp(`\\*\\*${name}\\*\\*:\\s*\`([^\`]+)\``))?.[1] ?? 'not set';
  return `Config: Mode ${modeOf(text) ?? 'not set'} · Delivery ${value('Delivery')} · Storage ${value('Storage')}`;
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
  t.blockedBy.filter((b) => !b.startsWith('#') && byId.get(b)?.status !== 'done' && byId.get(b)?.status !== 'dropped');

const label = (t: Ticket, root: string): string => `${t.id} ${title(readFileSync(t.file, 'utf8'))} (${relative(root, t.file)})`;

type Halt = { id: string; reason: string };
// Every Markdown file counts, also one whose name `readTickets` does not accept: a stop must not hide behind a file name.
const haltedIn = (work: string, tickets: Ticket[]): Halt[] => {
  const dir = join(work, 'tickets');
  if (!existsSync(dir)) return [];
  const byFile = new Map(tickets.map((t) => [t.file, t.id]));
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name.endsWith('.md')).flatMap((f) => {
    const file = join(f.parentPath, f.name);
    const text = readFileSync(file, 'utf8');
    const reason = /^dropped\b/.test(header(text, 'Status')) ? undefined : notRunReason(text);
    return reason ? [{ id: byFile.get(file) ?? basename(file, '.md'), reason }] : [];
  });
};
const stopLine = (halted: Halt[]): string =>
  `stopped: ${halted.map((h) => `the review of ${h.id} did not run (${h.reason})`).join('; ')}. The user decides: fix the cause and run /dev:review-code ${halted[0].id}, or waive it`;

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
  const active = tickets.filter((t) => t.status === 'in-progress');
  const inReview = tickets.filter((t) => t.status === 'in-review');
  const notes = readNotes(readIf(join(work, 'notes.md')));
  const gaps = (t: Ticket, text: string): string => {
    const n = flowGaps({ text, id: t.id, epic: t.epic, notes, upTo: stepOf(text) ?? 'identify' }).length;
    return n ? ` · missing in finished steps: ${n} (--check ${t.id})` : '';
  };
  const working = (t: Ticket): string => {
    const text = readFileSync(t.file, 'utf8');
    const open = (text.split(/^## /m)[0].match(/^\s*- \[ \]/gm) ?? []).length;
    return `${label(t, root)} · ${t.status} · Step: ${header(text, 'Step') || 'none'} · ${open}/${t.criteria} criteria open${gaps(t, text)}`;
  };
  list('In progress', active.map(working));
  list('In review, close once the commit is merged', inReview.map(working));
  const ready = tickets.filter((t) => t.status === 'ready');
  const frontier = ready.filter((t) => blockersOf(t, byId).length === 0);
  list('Ready', frontier.map((t) => label(t, root)));
  list('Blocked', ready.filter((t) => blockersOf(t, byId).length).map((t) => `${t.id} by ${blockersOf(t, byId).map((b) => `${b} (${byId.get(b)?.status ?? 'no file'})`).join(', ')}`));
  list('Waiting on an outside answer', tickets.filter((t) => t.status === 'waiting').map((t) => label(t, root)));

  const full = readFullSpecs(work);
  const rows = requirementRows(work);
  const ticketed = new Set(tickets.filter((t) => t.status !== 'dropped').flatMap((t) => t.requirements));
  const uncut = rows.filter((r) => marker(r.status) === '✅' && !ticketed.has(r.code)).map((r) => r.code);
  if (uncut.length) out.push('', `Decided, no ticket yet: ${uncut.join(' ')}`);
  list('Open requirements', rows.filter((r) => marker(r.status) !== '✅' && marker(r.status) !== '').map((r) => `${r.code} ${r.status}: ${r.where}`));
  const points = section(spec, 'Open points').split('\n').filter((l) => /⚠️|❌/.test(l)).map((l) => l.replace(/^[-*]\s*/, '')).concat(full.points);
  // An epic whose codes no local file lists (the full spec is on the tracker) shows only here that it is still to cut.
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
      if (t.type !== 'spike' && !/\bVERIFIED\b/.test(text.slice(Math.max(0, text.search(/^## Result/m))).replace(/NOT VERIFIED/g, ''))) wrong.push(`${t.id} is done but its Result has no VERIFIED verdict`);
    }
    if (t.status === 'done' || t.status === 'in-review') {
      const text = readFileSync(t.file, 'utf8');
      // Before 2.4.0 the tier stood in `## Test plan` and no review was recorded.
      const isFull = tierOf(text) === 'full' || /^[\s*`-]*Tier:[\s*`]*full\b/m.test(section(text, 'Test plan'));
      if (isTyped(text) && mode !== 'empowerment') typed.push(t.id);
      else if (isFull && !notRunReason(text) && reviewProblem({ text, mode })) unreviewed.push(t.id);
    }
  }
  if (unreviewed.length) wrong.push(`tier full, in-review or done with no recorded subagent review (or closed before 2.4.0): ${unreviewed.join(', ')}`);
  list('Your review, not done yet', typed.map((id) => `/dev:review-code ${id}`));
  list('Looks wrong', wrong);

  // A review that did not run stops all work, whatever the ticket's status says.
  const halted = haltedIn(work, tickets);
  const next = halted.length ? stopLine(halted)
    : active[0] ? `/dev:implement-ticket ${active[0].id} (resume at Step: ${header(readFileSync(active[0].file, 'utf8'), 'Step') || 'none'})`
    : frontier[0] ? `/dev:implement-ticket ${frontier[0].id}`
    : inReview[0] ? `/dev:implement-ticket ${inReview[0].id} (in review: close it once its commit is merged)`
    : uncut.length ? '/dev:plan-tickets (decided requirements have no ticket)'
    : uncutEpics.length ? '/dev:plan-tickets (an epic is not cut yet)'
    : points.length ? 'nothing left to work: what remains waits on the open points above, each owed by the person it names'
    : tickets.length ? 'nothing left to work' : '/dev:plan-spec or /dev:plan-tickets';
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
  const head = text.split(/^## /m)[0];
  const out: string[] = [`# ${t.id}: ${title(text)}`, `File: ${relative(root, t.file)} · Epic: ${t.epic}`];
  const halted = haltedIn(work, tickets);
  if (halted.length) out.push(`STOP: work is ${stopLine(halted)}`);
  for (const h of ['Type', 'Requirements', 'Status', 'Step', 'Base', 'Baseline', 'Files', 'Proof', 'Tier', 'Contained', 'Review', 'Reviewed']) {
    const v = header(head, h);
    if (v) out.push(`${h}: ${v}`);
  }
  out.push(`Blocked by: ${t.blockedBy.length ? t.blockedBy.map((b) => `${b} (${byId.get(b)?.status ?? 'no file'})`).join(', ') : 'nothing'}`);
  const what = head.match(/^\*\*What to build:\*\*[ \t]*(.*)$/m)?.[1];
  if (what) out.push('', `What to build: ${what}`);
  const criteria = head.split('\n').filter((l) => /^\s*- \[[ xX]\]/.test(l));
  if (criteria.length) out.push('', `Criteria (${criteria.filter((l) => /\[ \]/.test(l)).length} open of ${criteria.length}):`, ...criteria);

  const rows = requirementRows(work).filter((r) => t.requirements.includes(r.code));
  if (rows.length) out.push('', 'Requirements (spec):', ...rows.map((r) => `- ${r.code} ${r.status}: ${r.where}`));

  // Notes that bind the ticket: tagged or worded with its id, its epic or one of its requirement codes,
  // plus the repo-wide facts every ticket needs.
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

// The one ticket with this id, or why there is none.
const oneTicket = (work: string, id: string | undefined): { ticket: Ticket; tickets: Ticket[] } | { problem: string } => {
  const dir = join(work, 'tickets');
  const { tickets, misnamed } = existsSync(dir) ? readTickets(dir) : { tickets: [], misnamed: [] };
  const found = tickets.filter((t) => t.id.toLowerCase() === id?.toLowerCase());
  if (!found.length) return { problem: `no ticket file${misnamed.length ? `. Not read as tickets: ${misnamed.join(', ')}; ${NAME_RULE}` : ''}` };
  if (found.length > 1) return { problem: `${found.length} tickets have this id: ${found.map((t) => t.file).join(', ')}` };
  return { ticket: found[0], tickets };
};

const gapLine = ({ step, problem }: Gap): string => `[${step}] ${problem}`;

// What the ticket still lacks for the steps before its `Step:`, one line each. Empty means they are complete.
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
  if (!step) return [`**Step:** is "${header(text, 'Step')}": write the step you are about to do, one of ${STEPS.join(', ')}`];
  const out = flowGaps({ text, id: one.ticket.id, epic: one.ticket.epic, notes, upTo: step }).map(gapLine);
  if (STEPS.indexOf(step) > STEPS.indexOf('review') && tierOf(text)) {
    const review = reviewProblem({ text, mode: modeOf(configText(root, work)) }) ?? (step === 'deliver' ? snapshotProblem(root, text) : undefined);
    if (review) out.push(gapLine({ step: 'review', problem: review }));
  }
  return out;
};

// Why the ticket with this id may not be delivered, or undefined when it may. With `closing`, its commit exists:
// the code has moved on since, so only the recorded review is checked.
// A review that did not run anywhere stops every delivery, not only its own ticket's.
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
  const review = reviewProblem({ text, mode: modeOf(configText(root, work)) });
  if (review || closing) return review;
  const stale = snapshotProblem(root, text);
  if (stale) return stale;
  const gaps = flowGaps({ text, id: ticket.id, epic: ticket.epic, notes: readNotes(readIf(join(work, 'notes.md'))), upTo: 'close' });
  if (gaps.length) return `${gaps.length} missing:\n${gaps.map((g) => `  - ${gapLine(g)}`).join('\n')}`;
  if (/^\*\*Type:\*\*\s*spike\b/m.test(text.split(/^## /m)[0])) return undefined;
  // Last, because it is the slow part; then again whether the code is what was reviewed, in case the proof wrote to it.
  return proofProblem(root, text) ?? snapshotProblem(root, text);
};

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const b = args.indexOf('--branch');
  const branch = b === -1 ? undefined : args.splice(b, 2)[1] ?? '';
  const s = args.indexOf('--snapshot');
  if (s !== -1) args.splice(s, 1);
  const c = args.indexOf('--can-close');
  const closeId = c === -1 ? undefined : args.splice(c, 2)[1];
  const g = args.indexOf('--can-deliver');
  const deliverId = g === -1 ? undefined : args.splice(g, 2)[1];
  const k = args.indexOf('--check');
  const checkId = k === -1 ? undefined : args.splice(k, 2)[1] ?? '';
  const i = args.indexOf('--ticket');
  const id = i === -1 ? undefined : args.splice(i, 2)[1];
  const work = args[0] ?? '.work';
  const extra = args.slice(1).concat(args.slice(0, 1).filter((a) => a.startsWith('--')));
  if (extra.length) {
    console.error(`state: does not understand ${extra.join(' ')}; give one work dir and at most one --ticket <ID>, --check <ID or spec>, --can-deliver <ID> or --can-close <ID>, with --branch <name>`);
    process.exit(1);
  }
  if (!existsSync(work)) {
    console.error(`state: ${work} does not exist: the repo has no recorded work`);
    process.exit(1);
  }
  if (s !== -1) {
    const elsewhere = branchProblem(dirname(resolve(work)), branch);
    if (elsewhere) {
      console.error(`state: no snapshot: ${elsewhere}`);
      process.exit(1);
    }
    let tree: string | undefined;
    try {
      tree = codeTree(dirname(resolve(work)));
    } catch (e) {
      console.error(`state: no snapshot: ${(e as Error).message}`);
      process.exit(1);
    }
    if (!tree) {
      console.error('state: no snapshot: this is not a git repository');
      process.exit(1);
    }
    console.log(tree);
  } else if (g !== -1 || c !== -1) {
    const [verb, id] = c === -1 ? ['can-deliver', deliverId] : ['can-close', closeId];
    const problem = deliveryProblem(work, id, { closing: c !== -1, branch });
    if (problem) {
      console.error(`${verb}: ${id ?? '(no id given)'}: NO: ${problem}`);
      process.exit(1);
    }
    console.log(`${verb}: ${id}: yes`);
  } else if (checkId !== undefined) {
    const missing = checkProblems(work, checkId);
    if (missing.length) {
      console.error(`check: ${checkId || '(no id given)'}: NOT COMPLETE, ${missing.length} missing. Supply each before going on:\n${missing.map((m) => `  - ${m}`).join('\n')}`);
      process.exit(1);
    }
    console.log(`check: ${checkId}: complete`);
  } else if (i !== -1) {
    const text = id ? brief(work, id) : undefined;
    if (!text) {
      console.error(`state: no ticket file for ${id ?? '(no id given)'} under ${join(work, 'tickets')}`);
      process.exit(1);
    }
    console.log(text);
  } else console.log(overview(work));
}
