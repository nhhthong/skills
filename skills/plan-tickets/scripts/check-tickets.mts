// Lint a ticket breakdown before it is published: file names, header lines, ids, blocking edges,
// Files and Proof lines, text left from the template, requirement codes, open points and coverage. Prints one line per problem; exits 1 when there is any.
//
//   node check-tickets.mts [tickets dir] [--epic <slug>] [--spec <spec-index.md>] [--covers R1.1,R1.2]
//
// Defaults: tickets dir `.work/tickets`, spec `.work/spec-index.md` when it exists. Problems are reported for the
// named epic only, or, with no epic, for every folder but `tracked/` and `external/`. Exit 0 means no problem.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Ticket = {
  id: string;
  nn: string | undefined;
  nnOrder: number | undefined;
  file: string;
  epic: string;
  type: string;
  status: string;
  requirements: string[];
  blockedBy: string[];
  criteria: number;
};

export type Options = { epic?: string; spec?: string; covers?: string[] };

// Whether this module is the script being run. Node resolves symlinks in `import.meta.url` but not in `argv[1]`,
// and the skills folder may be installed as a symlink, so both sides are compared as real paths.
export const isMain = (moduleUrl: string): boolean => {
  const script = process.argv[1];
  return script !== undefined && existsSync(script) && realpathSync(fileURLToPath(moduleUrl)) === realpathSync(script);
};

// Strip fenced code blocks (``` or ~~~) while preserving line count, so headings, headers,
// or checkboxes inside examples are never parsed as ticket metadata.
export const stripFences = (text: string): string => {
  const out: string[] = [];
  let fence: { ch: string; len: number } | undefined;
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^[ \t]*(`{3,}|~{3,})/);
    if (!fence) {
      if (m) {
        fence = { ch: m[1][0], len: m[1].length };
        out.push('');
      } else out.push(line);
    } else {
      const close = line.match(/^[ \t]*(`{3,}|~{3,})[ \t]*$/);
      if (close && close[1][0] === fence.ch && close[1].length >= fence.len) fence = undefined;
      out.push('');
    }
  }
  return out.join('\n');
};

// Everything above the first unfenced `## ` heading, with fenced code blocks stripped.
export const headOf = (text: string): string => {
  const stripped = stripFences(text);
  const idx = stripped.search(/^## /m);
  return idx === -1 ? stripped : stripped.slice(0, idx);
};

const CHECKBOX = /^\s*(?:[-*+]|\d+[.)]) \[[ xX]\].*$/gm;
// The acceptance criteria: checkboxes above the first `## ` heading, or under `## Acceptance criteria`. Those elsewhere,
// such as in `## Test plan`, do not count.
export const criteriaOf = (text: string): string[] => `${headOf(text)}\n${stripFences(section(text, 'Acceptance criteria'))}`.match(CHECKBOX) ?? [];
export const isOpenCriterion = (line: string): boolean => /^\s*\S+ \[ \]/.test(line);

// The metadata header lines at the top of a ticket: stops at `**What to build:**`, first checkbox, or first `## `.
export const metaBlock = (text: string): string => {
  const lines = headOf(text).split('\n');
  const stop = lines.findIndex((l) => /^\*\*What to build:\*\*/i.test(l) || /^\s*(?:[-*+]|\d+[.)]) \[[ xX]\]/.test(l));
  return (stop === -1 ? lines : lines.slice(0, stop)).join('\n');
};

// The body of a `## <name>` section, fence-aware and without prefix collisions (e.g. `## Result format` != `## Result`).
// A note in parentheses after the name is allowed: the v2 template wrote `## Test plan (added by /dev:implement-ticket)`.
export const section = (text: string, name: string): string => {
  const raw = text.split(/\r?\n/);
  const clean = stripFences(text).split('\n');
  const re = new RegExp(`^## ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s*\\([^)]*\\))?\\s*$`, 'i');
  const start = clean.findIndex((l) => re.test(l));
  if (start === -1) return '';
  const end = clean.findIndex((l, i) => i > start && /^## /.test(l));
  return raw.slice(start + 1, end === -1 ? undefined : end).join('\n').trim();
};

const HEADERS = ['Type', 'Parent', 'Requirements', 'Blocked by', 'Status', 'New infrastructure'];
// Every ticket that builds something says where it lands and what shows it done.
const WORK_HEADERS = ['Files', 'Proof'];
const TYPES = new Set(['feature', 'task', 'bug', 'spike']);
const STATUSES = new Set(['ready', 'in-progress', 'in-review', 'waiting', 'done', 'dropped']);
const ID = /[A-Za-z][A-Za-z0-9]*-\d+/;
// Supports optional split suffix like `02b-T-9-slug.md` so splits never collide on `<NN>`.
const FILE = new RegExp(`^(?:(\\d{2})([a-z])?-)?(${ID.source})-[a-z0-9-]+\\.md$`);
const IDS = new RegExp(`${ID.source}|#\\d+`, 'g');
const NONE = /^none\b/i;

/** A blocker that lives on a tracker (`#12`, `GH-12`, `GL-12`) and has no ticket file here: its state is read there. */
export const isTrackerRef = (id: string): boolean => /^(?:#|G[HL]-)\d+$/i.test(id);

/** A decided requirement that needs no ticket: `✅ (already built, <where>)` or `✅ (descoped, D-n)`. */
export const needsNoTicket = (status: string): boolean => /\(\s*(?:already built|descoped)\b/i.test(status);

export const header = (text: string, name: string): string | undefined =>
  text.match(new RegExp(`^\\*\\*${name}:\\*\\*[ \\t]*(.*)$`, 'm'))?.[1].trim();

// Rejects template placeholders like `<files>` or `<file>:<line>` (no alphanumeric text outside `<...>`).
export const isTemplatePlaceholder = (value: string): boolean =>
  /<[^<>]+>/.test(value) && !/[\p{L}\p{N}]/u.test(value.replace(/<[^<>]*>/g, ''));

// Text the template of TICKET.md holds for the writer to replace.
export const templateProblems = (text: string): string[] => {
  const head = headOf(text);
  const meta = metaBlock(text);
  const out: string[] = [];
  if (/end-to-end behaviour this ticket makes work, from the user's perspective/i.test(head)) out.push('**What to build:** still holds the sentence of the template: say what this ticket makes work');
  if (criteriaOf(text).some((c) => /\] (?:Acceptance criterion|Concrete observable outcome) \d+\s*$/.test(c))) out.push('an acceptance criterion is still the one of the template');
  for (const h of [...HEADERS, ...WORK_HEADERS]) {
    const val = header(meta, h) ?? '';
    if (isTemplatePlaceholder(val) || (h === 'Proof' && val === 'npm test -- handler.test.ts exits 0')) {
      out.push(`**${h}:** still holds the text of the template`);
    }
  }
  return out;
};

// Codes split on commas or spaces; a parenthesised note like "(partial)" is dropped. Every other token is
// kept, so a mistyped code is reported as not in the spec index instead of vanishing.
const codes = (value: string | undefined): string[] =>
  !value || NONE.test(value) ? [] : value.replace(/\([^)]*\)/g, ' ').split(/[,\s]+/).filter(Boolean);

// The first marker in a status cell decides it, so "✅ D-3 (was ⚠️)" counts as decided.
const marker = (status: string): string | undefined => status.match(/✅|⚠️|❌/)?.[0];

const TABLE_HEADERS = new Set(['ID', 'Metric', 'Component', 'Epic']);

// Requirement code to its status cell, scoped to `## Requirements` and `## Metrics` (or bare tables with no `## ` headings).
export const readSpec = (text: string): Map<string, string> => {
  const spec = new Map<string, string>();
  const hasHeadings = /^## /m.test(stripFences(text));
  const tables = hasHeadings
    ? [section(text, 'Requirements'), section(text, 'Metrics')].filter(Boolean).join('\n')
    : text;
  for (const line of tables.split(/\r?\n/)) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 2 || TABLE_HEADERS.has(cells[0]) || /^:?-+:?$/.test(cells[0]) || /\s/.test(cells[0]) || !cells[0]) continue;
    spec.set(cells[0], cells[cells.length - 1]);
  }
  return spec;
};

// The stories of a full spec ("R1.1. As a ..."), and its open points. A story is decided unless an open point names it;
// an open point that holds a ✅ is settled.
export const readFullSpec = (text: string): { stories: { code: string; text: string; status: string }[]; points: string[] } => {
  const points = section(text, 'Open points').split(/\r?\n/)
    .filter((l) => /^\s*([-*]|\d+\.)\s/.test(l) && !l.includes('✅'))
    .map((l) => l.replace(/^\s*([-*]|\d+\.)\s+/, '').trim())
    .filter((l) => !/^none\b/i.test(l));
  const held = new Set<string>();
  for (const l of points) {
    for (const c of l.match(/\bR\d+\.\d+\b/g) ?? []) held.add(c);
    for (const [, g, from, g2, to] of l.matchAll(/\bR(\d+)\.(\d+)\s*(?:-|–|to|\.\.)\s*(?:R(\d+)\.)?(\d+)\b/g)) {
      if ((g2 === undefined || g2 === g) && Number(to) - Number(from) <= 500) {
        for (let n = Number(from); n <= Number(to); n++) held.add(`R${g}.${n}`);
      }
    }
  }
  const stories = section(text, 'User stories').split(/\r?\n/).flatMap((l) => {
    const m = l.match(/^\s*(?:[-*]\s+)?(?:\*\*)?(R\d+\.\d+)\b[.:]?(?:\*\*)?\s*(.*)$/);
    return m ? [{ code: m[1], text: m[2].trim(), status: held.has(m[1]) ? '⚠️ open point' : needsNoTicket(m[2]) ? `✅ ${m[2].match(/\(\s*(?:already built|descoped)[^)]*\)?/i)![0]}` : '✅' }] : [];
  });
  return { stories, points };
};

// Every full spec in the work dir: `spec.md` and `spec-<name>.md`.
export const readFullSpecs = (work: string): ReturnType<typeof readFullSpec> => {
  const files = existsSync(work)
    ? readdirSync(work).filter((f) => {
      if (!/^spec(-.*)?\.md$/.test(f) || f === 'spec-index.md') return false;
      try { return statSync(join(work, f)).isFile(); } catch { return false; }
    }).sort()
    : [];
  const all = files.map((f) => readFullSpec(readFileSync(join(work, f), 'utf8')));
  return { stories: all.flatMap((s) => s.stories), points: all.flatMap((s) => s.points) };
};

// Folders `implement-ticket` writes for tickets from elsewhere; their names follow the other tracker.
const OUTSIDE = new Set(['tracked', 'external']);

const normalizeEpic = (epic: string | undefined): string | undefined =>
  epic?.replace(/[\\/]+$/, '') || undefined;

// Which folders get problems reported: the epic when one is named, else every folder but OUTSIDE.
// Tickets elsewhere are still read, so blockers that point at them resolve.
export const inScopeDir = (epic: string | undefined) => {
  const clean = normalizeEpic(epic);
  return (relDir: string): boolean => clean ? relDir === clean : !OUTSIDE.has(relDir.split(/[\\/]/)[0]);
};

export const readTickets = (dir: string, inScope: (relDir: string) => boolean = () => true): { tickets: Ticket[]; problems: string[]; misnamed: string[] } => {
  const misnamed: string[] = [];
  const tickets: Ticket[] = [];
  const problems: string[] = [];
  const rawEntries = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.md')).sort();
  const files: string[] = [];
  for (const p of rawEntries) {
    const full = join(dir, p);
    try {
      if (statSync(full).isFile()) files.push(p);
    } catch {
      if (inScope(dirname(p))) problems.push(`${full}: broken symlink or unreadable file`);
    }
  }
  for (const rel of files) {
    const file = join(dir, rel);
    const name = basename(rel);
    const m = name.match(FILE);
    const report = inScope(dirname(rel));
    if (!m) {
      misnamed.push(file);
      if (report) problems.push(`${file}: file name is not <NN>-<ID>-<slug>.md`);
      continue;
    }
    const text = readFileSync(file, 'utf8');
    const meta = metaBlock(text);
    const head = headOf(text);
    const rawBlockedBy = header(meta, 'Blocked by') ?? '';
    const cleanedBlockedBy = rawBlockedBy.replace(/\([^)]*\)/g, ' ').trim();
    const blockedBy = !cleanedBlockedBy || NONE.test(cleanedBlockedBy) ? [] : cleanedBlockedBy.match(IDS) ?? [];
    const nn = m[1] === undefined ? undefined : `${m[1]}${m[2] ?? ''}`;
    const nnOrder = m[1] === undefined ? undefined : Number(m[1]) * 27 + (m[2] ? m[2].charCodeAt(0) - 96 : 0);
    const rawStatus = header(meta, 'Status') ?? '';
    const t: Ticket = {
      id: m[3],
      nn,
      nnOrder,
      file,
      epic: dirname(rel),
      type: header(meta, 'Type') ?? '',
      status: rawStatus.split(/\s+/)[0],
      requirements: codes(header(meta, 'Requirements')),
      blockedBy,
      criteria: criteriaOf(text).length,
    };
    tickets.push(t);
    if (!report) continue;
    const title = head.match(/^# (\S+?):/m)?.[1];
    if (title !== t.id) problems.push(`${file}: title line is not "# ${t.id}: <title>"`);
    for (const h of HEADERS) if (header(meta, h) === undefined) problems.push(`${file}: missing **${h}:** line`);
    if (t.type !== 'spike')
      for (const h of WORK_HEADERS) if (!header(meta, h)) problems.push(`${file}: missing or empty **${h}:** line`);
    if (!TYPES.has(t.type)) problems.push(`${file}: Type "${t.type}" is not feature, task, bug or spike`);
    if (!STATUSES.has(t.status) || rawStatus !== t.status) problems.push(`${file}: Status "${rawStatus}" is not ready, in-progress, in-review, waiting, done or dropped`);
    if (cleanedBlockedBy && !NONE.test(cleanedBlockedBy) && !blockedBy.length) {
      problems.push(`${file}: Blocked by "${rawBlockedBy}" names no ticket id`);
    }
    if (t.status !== 'done' && t.status !== 'dropped') for (const p of templateProblems(text)) problems.push(`${file}: ${p}`);
    if (t.type !== 'spike' && t.criteria === 0) problems.push(`${file}: no acceptance criterion (- [ ] line)`);
  }
  return { tickets, problems, misnamed };
};

export const checkTickets = (dir: string, opts: Options = {}): string[] => {
  const epic = normalizeEpic(opts.epic);
  const scopeDir = inScopeDir(epic);
  const inScope = (t: Ticket): boolean => scopeDir(t.epic);
  const { tickets, problems } = readTickets(dir, scopeDir);
  if (epic && !tickets.some(inScope)) {
    problems.push(`${join(dir, epic)}: no tickets found for epic "${epic}"`);
    return problems;
  }
  const byId = new Map<string, Ticket>();
  const byIdLower = new Map<string, Ticket>();
  for (const t of tickets) {
    const key = t.id.toLowerCase();
    const seen = byIdLower.get(key);
    if (seen && (inScope(t) || inScope(seen))) problems.push(`${t.file}: id ${t.id} is also used by ${seen.file}`);
    else if (!seen) {
      byId.set(t.id, t);
      byIdLower.set(key, t);
    }
  }
  const byNn = new Map<string, Ticket>();
  for (const t of tickets.filter((t) => t.nn !== undefined && scopeDir(t.epic))) {
    const key = `${t.epic}/${t.nn}`;
    const seen = byNn.get(key);
    if (seen) problems.push(`${t.file}: number ${t.nn} is also used by ${seen.file}`);
    else byNn.set(key, t);
  }
  const spec = opts.spec && existsSync(opts.spec) ? readSpec(readFileSync(opts.spec, 'utf8')) : new Map<string, string>();
  if (opts.spec) for (const s of readFullSpecs(dirname(opts.spec)).stories) if (!spec.has(s.code)) spec.set(s.code, s.status);
  const live = (t: Ticket): boolean => t.status !== 'dropped';

  // Every ticket reachable through Blocked by, for the spike check.
  const blockers = (t: Ticket, seen = new Set<string>()): Set<string> => {
    for (const b of t.blockedBy) {
      if (seen.has(b)) continue;
      seen.add(b);
      const bt = byId.get(b);
      if (bt) blockers(bt, seen);
    }
    return seen;
  };

  for (const t of tickets.filter(inScope)) {
    for (const b of t.blockedBy) {
      const bt = byId.get(b);
      if (!bt && isTrackerRef(b)) continue;
      if (b === t.id) problems.push(`${t.file}: blocked by itself`);
      else if (!bt) problems.push(`${t.file}: blocked by ${b}, which has no ticket file`);
      else if (live(t) && !live(bt)) problems.push(`${t.file}: blocked by ${b}, which is dropped`);
      else if (bt.epic === t.epic && bt.nnOrder !== undefined && t.nnOrder !== undefined && bt.nnOrder >= t.nnOrder)
        problems.push(`${t.file}: blocked by ${b}, which is numbered after it (blockers first)`);
    }
    // An index with no requirement (a full spec kept on the tracker leaves only `## Epics`) has nothing to check against.
    if (!spec.size || !live(t)) continue;
    for (const c of t.requirements) {
      const status = spec.get(c);
      if (status === undefined) problems.push(`${t.file}: requirement ${c} is not in the spec index`);
      else if (t.type !== 'spike' && marker(status) === '⚠️') {
        // A tracker blocker with no file here cannot be checked; a local spike must cover this open requirement (or have no specific requirement).
        const spike = [...blockers(t)].some((b) => {
          const bt = byId.get(b);
          if (!bt && isTrackerRef(b)) return true;
          return bt?.type === 'spike' && (!bt.requirements.length || bt.requirements.includes(c));
        });
        if (!spike) problems.push(`${t.file}: needs open requirement ${c} (${status}) but no spike blocks it`);
      } else if (t.type !== 'spike' && marker(status) === '❌' && !t.blockedBy.length) {
        // An outside party cannot be answered by a spike, but the wait must still show as a blocker.
        problems.push(`${t.file}: needs blocked requirement ${c} (${status}) but nothing blocks it`);
      }
    }
  }

  // Blocking cycles, reported once each.
  const state = new Map<string, 'open' | 'done'>();
  const reported = new Set<string>();
  const walk = (t: Ticket, path: string[]): void => {
    state.set(t.id, 'open');
    for (const b of t.blockedBy) {
      const bt = byId.get(b);
      if (!bt) continue;
      if (state.get(b) === 'open') {
        const cycle = [...path.slice(path.indexOf(b)), b];
        const key = [...cycle].sort().join();
        if (!reported.has(key) && cycle.some((id) => inScope(byId.get(id)!))) {
          reported.add(key);
          problems.push(`${t.file}: blocking cycle ${cycle.join(' -> ')}`);
        }
      } else if (!state.has(b)) walk(bt, [...path, b]);
    }
    state.set(t.id, 'done');
  };
  for (const t of tickets) if (!state.has(t.id)) walk(t, [t.id]);

  for (const c of opts.covers ?? []) {
    if (!tickets.some((t) => inScope(t) && live(t) && t.type !== 'spike' && t.requirements.includes(c)))
      problems.push(`${epic ? join(dir, epic) : dir}: requirement ${c} has no ticket`);
  }
  return problems;
};

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const take = (name: string): string | undefined => {
    const i = args.indexOf(name);
    if (i === -1) return undefined;
    const val = args[i + 1];
    if (val === undefined || val.startsWith('-')) {
      console.error(`check-tickets: ${name} needs a value`);
      process.exit(1);
    }
    args.splice(i, 2);
    return val;
  };
  const epic = take('--epic');
  const covers = take('--covers')?.split(',').map((c) => c.trim()).filter(Boolean);
  const given = take('--spec');
  const unknown = args.filter((a) => a.startsWith('-'));
  if (unknown.length || args.length > 1) {
    console.error(`check-tickets: does not understand ${[...unknown, ...args.slice(1)].join(' ')}`);
    process.exit(1);
  }
  if (given && !existsSync(given)) {
    console.error(`check-tickets: spec index ${given} does not exist`);
    process.exit(1);
  }
  const spec = given ?? '.work/spec-index.md';
  const dir = args[0] ?? '.work/tickets';
  if (!existsSync(dir)) {
    console.error(`check-tickets: ${dir} does not exist`);
    process.exit(1);
  }
  const problems = checkTickets(dir, { epic, spec, covers });
  if (problems.length) {
    console.log(`check-tickets: ${problems.length} problem(s)`);
    for (const p of problems) console.log(`  - ${p}`);
    process.exit(1);
  }
  console.log(`check-tickets: ${epic ? `epic ${normalizeEpic(epic)}` : dir} agrees with the ticket rules`);
}
