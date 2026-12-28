// The flow check: did a ticket, or the spec index, leave behind what each finished step has to leave?
// It checks that the record is there and in a fixed form. Whether the record is true is the review's job.
import { criteriaOf, header as rawHeader, isOpenCriterion, metaBlock, needsNoTicket, section, stripFences, templateProblems } from '../../plan-tickets/scripts/check-tickets.mts';
import { isSpike, planProblem, tierOf } from './review-line.mts';

export type Note = { id: string; date: string; kind: string; tags: string; text: string };

// The order `implement-ticket` works in. `Step:` names the one about to be done, so every step before it is finished.
export const STEPS = ['identify', 'orient', 'fill gaps', 'plan proof', 'build', 'review', 'deliver', 'close'] as const;
export type Step = (typeof STEPS)[number];
export type Gap = { step: Step; problem: string };

export { section };
export const header = (text: string, name: string): string => rawHeader(text, name) ?? '';

export const stepOf = (text: string): Step | undefined => {
  const value = header(metaBlock(text), 'Step').replace(/[`*_]/g, '').toLowerCase();
  return STEPS.find((s) => value === s || value.startsWith(`${s} `));
};

const LABELS = ['Goal', 'Proof', 'Able to fail', 'Tier recheck', 'Verdict', 'Findings', 'Applied'];
const labelRe = (name: string): RegExp => new RegExp(`^[\\s*_\`-]*${name}[*_\`\\s]*(?:\\([^)]*\\)[*_\`\\s]*)?:`, 'i');
const isLabel = (line: string, name: string): boolean => labelRe(name).test(line);

// What follows a `<name>:` line of the Result, on that line or, when it stands alone, on the next one. The last such line counts.
// Slices after the full label regex match so colons inside parentheses (like URLs or `(see: ...)`) never hijack extraction.
const rawResultLine = (result: string, name: string): string => {
  const lines = result.split(/\r?\n/);
  const re = labelRe(name);
  const at = lines.findLastIndex((l) => re.test(l));
  if (at === -1) return '';
  const match = re.exec(lines[at])!;
  const own = lines[at].slice(match[0].length).replace(/^[\s*_]+/, '').trim();
  if (own) return own;
  const next = lines.slice(at + 1).find((l) => l.trim()) ?? '';
  return LABELS.some((n) => isLabel(next, n)) || next.startsWith('#') ? '' : next.replace(/^\s*(?:[-*]\s+)?/, '').trim();
};
const resultLine = (result: string, name: string): string => rawResultLine(result, name).replace(/[*_`]/g, '').trim();

// The labelled lines of `## Result`: above the first `###` heading and outside code fences, so a report pasted
// below them, or quoted in a fence, never replaces the ticket's own verdict or proof.
const resultLines = (text: string): string => {
  const clean = stripFences(section(text, 'Result'));
  const report = clean.search(/^#{3,6} /m);
  return report === -1 ? clean : clean.slice(0, report);
};

export const PROOF_FORMS = '`Proof: `<command>` -> <the output that decides it>`, the command alone in backticks and red when the work is wrong, or `Proof: by hand: <what you did and saw>` when no command can show it';

/** The proof of the `## Result` itself, never one quoted in a report below it: the command the gate reruns, or what was done by hand. */
export const proofOf = (text: string): { command: string } | { byHand: string } | undefined => {
  const line = rawResultLine(resultLines(text), 'Proof');
  const command = line.match(/^(`+)(.+?)\1(?!`)/)?.[2].trim();
  if (command) return { command };
  const byHand = line.match(/^by hand:\s*(.*[\p{L}\p{N}].*)$/iu)?.[1];
  return byHand ? { byHand } : undefined;
};

const BY = '`By: user`, `By: explore-decide` or `By: agent, easy to undo`';
const SIGNED_BY = /\bBy: (user|explore-decide|agent, easy to undo)\b/;

// Every decision that binds the ticket says who made it, so one the agent took alone cannot pass for a requirement.
// Only a signed decision can supersede an earlier decision.
const decisionProblems = ({ id, epic, notes }: { id: string; epic: string; notes: Note[] }): string[] => {
  const decisions = notes.filter((n) => n.kind === 'decision');
  const replaced = new Set(
    decisions
      .filter((n) => SIGNED_BY.test(n.text))
      .flatMap((n) => [...n.text.matchAll(/\bsupersedes\s+(D-\d+)\b/gi)].map((m) => m[1])),
  );
  const unsigned = decisions
    .filter((n) => !replaced.has(n.id) && n.tags.split(/[,\s]+/).some((t) => t.toLowerCase() === id.toLowerCase() || t === `epic:${epic}`))
    .filter((n) => !SIGNED_BY.test(n.text))
    .map((n) => n.id);
  return unsigned.length
    ? [`${unsigned.join(', ')} in .work/notes.md: no word on who decided. Append each line again with ${BY} at its end. A choice that is hard to reverse (a data store, a public API shape, a service boundary, auth, money) goes through explore-decide first`]
    : [];
};

// Accepts both piped GFM tables (`| a | b | c | d |`) and pipe-less-edge GFM tables (`a | b | c | d`).
const isRow = (line: string): boolean => {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  const cells = stripped.split('|').map((c) => c.trim());
  return cells.length >= 4 && cells.every(Boolean) && !cells.every((c) => /^:?-+:?$/.test(c));
};

const testPlanProblems = (text: string, id: string): string[] => {
  const plan = section(text, 'Test plan');
  if (tierOf(text) === 'check') return /^\W*(Proof|No test):\s*\S/m.test(plan) ? [] : ['`## Test plan` has no `Proof: <command>` or `No test: <reason>` line'];
  const covered = plan.match(/(?<!\bnot\s)\bcovered by ([A-Za-z][A-Za-z0-9]*-\d+)/i);
  if (covered && covered[1].toLowerCase() !== id.toLowerCase()) return [];
  const out = ['Seams', 'Baseline'].filter((n) => !new RegExp(`^\\W*${n}\\W*:\\W*\\S`, 'm').test(plan)).map((n) => `\`## Test plan\` has no \`${n}:\` line`);
  // The first full row of the table is its heading.
  if (plan.split(/\r?\n/).filter(isRow).length < 2) out.push('`## Test plan` has no table row that names what is proven, its kind, its proof and where the expected value comes from');
  return out;
};

const buildProblems = (text: string, result: string): string[] => {
  const meta = metaBlock(text);
  const out: string[] = [];
  if (!/^`?[0-9a-f]{7,40}\b/.test(header(meta, 'Base'))) out.push('**Base:** is not a commit id (`git rev-parse --short HEAD` before the first change)');
  if (tierOf(text) !== 'check' && !header(meta, 'Baseline')) out.push('**Baseline:** is empty: write `green`, `red: <failing checks>` or `none: no code at Base`');
  const open = criteriaOf(text).filter(isOpenCriterion).map((l) => l.replace(/^\s*\S+ \[ \]\s*/, ''));
  if (open.length) out.push(`acceptance criteria not ticked (${open.length}): ${open.map((c) => `"${c.slice(0, 60)}"`).join(', ')}. Meet and prove each, then tick it`);
  if (!resultLine(result, 'Proof')) out.push(`\`## Result\` has no \`Proof:\` line: ${PROOF_FORMS}`);
  else if (!proofOf(text)) out.push(`the \`Proof:\` line of \`## Result\` cannot be rerun: write ${PROOF_FORMS}`);
  if (tierOf(text) !== 'check' && !resultLine(result, 'Able to fail')) out.push('`## Result` has no `Able to fail: <how the proof was seen red>` line (PROOF.md of test-plan)');
  return out;
};

// The tier was picked before the code existed. A `full` ticket has nothing to be raised to.
const recheckProblems = (text: string, result: string): string[] => {
  const tier = tierOf(text);
  if (!tier || tier === 'full') return [];
  const [, holds, why] = resultLine(result, 'Tier recheck').match(/^(check|light|full) holds:\s*(.*)$/i) ?? [];
  if (holds?.toLowerCase() === tier && /[\p{L}\p{N}]/u.test(why.replace(/<[^<>]*>/g, ''))) return [];
  return [`\`## Result\` has no \`Tier recheck: ${tier} holds: <what the diff touches>\` line: answer the questions of step 2 of test-plan again on the real diff`];
};

const findingProblems = (text: string, result: string): string[] => {
  if (!header(metaBlock(text), 'Review').startsWith('subagents: ')) return [];
  const [, act, fixed, kept] = (resultLine(result, 'Findings').match(/(\d+) act on, (\d+) fixed, (\d+) kept/i) ?? []).map(Number);
  if (act === undefined) return ['`## Result` has no `Findings: <n> act on, <n> fixed, <n> kept` line'];
  const out: string[] = [];
  if (fixed + kept !== act) out.push(`Findings: ${act} act on, but ${fixed} fixed and ${kept} kept (both count \`Act on\` findings only): fix the others, or keep each with its reason`);
  const reasons = result.split(/\r?\n/).filter((l) => /^\s*[-*] \**Kept\**:\**\s*\S/i.test(l)).length;
  if (reasons < kept) out.push(`Findings: ${kept} kept, but ${reasons} \`- Kept: <finding>: <reason>\` lines`);
  return out;
};

const verdictProblems = (result: string): string[] => {
  const verdict = resultLine(result, 'Verdict');
  const out: string[] = [];
  if (!/^VERIFIED[.\s]*$/.test(verdict)) out.push(verdict ? `the verdict is "${verdict.slice(0, 80)}": only VERIFIED, alone on its line, is delivered (notes go on a line of their own)` : '`## Result` has no `Verdict: VERIFIED` line above its first `###` heading');
  if (!resultLine(result, 'Applied')) out.push('`## Result` has no `Applied: <leaf reads and skills called>` line');
  return out;
};

/** What the steps before `upTo` should have left in the ticket and have not. The review lines themselves belong to `reviewProblem`. */
export const flowGaps = ({ text, id, epic, notes, upTo }: { text: string; id: string; epic: string; notes: Note[]; upTo: Step }): Gap[] => {
  if (isSpike(text)) return [];
  const result = resultLines(text);
  const plan = planProblem(text);
  const left: Partial<Record<Step, string[]>> = {
    identify: templateProblems(text),
    'fill gaps': decisionProblems({ id, epic, notes }),
    'plan proof': plan ? [plan] : testPlanProblems(text, id),
    build: buildProblems(text, result),
    review: [...recheckProblems(text, result), ...findingProblems(text, result)],
    deliver: verdictProblems(result),
  };
  return STEPS.slice(0, STEPS.indexOf(upTo)).flatMap((step) => (left[step] ?? []).map((problem) => ({ step, problem })));
};

type Row = { code: string; status: string };

// The codes a text names, with ranges ("R1.1-R1.4") spelled out (bounded at 500 to prevent OOM on typos).
export const codesIn = (text: string): Set<string> => {
  const out = new Set(text.match(/\bR\d+\.\d+\b/g) ?? []);
  for (const [, group, from, group2, to] of text.matchAll(/\bR(\d+)\.(\d+)\s*(?:-|–|to|\.\.)\s*(?:R(\d+)\.)?(\d+)\b/g)) {
    const start = Number(from);
    const end = Number(to);
    if ((group2 === undefined || group2 === group) && end >= start && end - start <= 500) {
      for (let n = start; n <= end; n++) out.add(`R${group}.${n}`);
    }
  }
  return out;
};

/** What is missing from the spec: `index` is spec-index.md, `rows` every requirement it or a full spec lists. */
export const specGaps = ({ index, rows, notes }: { index: string; rows: Row[]; notes: Note[] }): string[] => {
  const out: string[] = [];
  // With only epics here, the full spec and its codes are on the tracker.
  if (!rows.length && !section(index, 'Epics')) out.push('no requirement has a code: one line per requirement, as plan-spec says');
  for (const code of new Set(rows.map((r) => r.code).filter((c, i, all) => all.indexOf(c) !== i))) out.push(`${code} is listed twice: every requirement has its own code`);
  const points = section(index, 'Open points').split('\n').filter((l) => /\bO-\d+\b/.test(l));
  const inIndex = new Set(
    `${section(index, 'Requirements')}\n${section(index, 'Metrics')}`.match(/\b[RM]\d+(?:\.\d+)?\b/g) ?? [],
  );
  for (const { code, status } of rows) {
    const mark = status.match(/✅|⚠️|❌/)?.[0];
    if (!mark) out.push(`${code} has no status: ✅ decided, ⚠️ open or ❌ blocked`);
    if ((mark !== '⚠️' && mark !== '❌') || !inIndex.has(code)) continue;
    const point = status.match(/\bO-\d+\b/)?.[0];
    if (!point) out.push(`${code} is ${mark} but names no open point (O-n)`);
    else if (!points.some((l) => new RegExp(`\\b${point}\\b`).test(l))) out.push(`${code} waits on ${point}, which is not under \`## Open points\``);
  }
  for (const l of points) if (!l.includes('✅') && !/\bowed by\s+(?!<)\S/i.test(l)) out.push(`${l.match(/\bO-\d+\b/)![0]} does not say who owes the answer ("Owed by <who>")`);
  const epics = section(index, 'Epics');
  if (epics) {
    const cut = codesIn(epics);
    for (const { code, status } of rows) if (/^R\d+\.\d+$/.test(code) && !needsNoTicket(status) && !cut.has(code)) out.push(`${code} belongs to no epic under \`## Epics\``);
  }
  for (const id of new Set(section(index, 'Decisions').match(/^\s*[-*]\s*(?:\*\*)?D-\d+/gm)?.map((m) => m.match(/D-\d+/)![0]) ?? []))
    if (!notes.some((n) => n.id === id)) out.push(`${id} is listed as a decision but has no line in .work/notes.md`);
  return out;
};
