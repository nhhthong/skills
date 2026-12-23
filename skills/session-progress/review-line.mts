// The `Review:` line of a ticket: parse it, and decide whether the ticket may be delivered.
// The forms it takes are defined in `review-code` (subagents, NOT RUN, waived) and `implement-ticket` step 5 (self, none).

type Line = { text: string; fenced: boolean };

// Lines with a flag for fenced code, where a heading or a `Review:` is somebody's output and not the ticket's own.
const linesOf = (text: string): Line[] => {
  let fence = '';
  return text.split(/\r?\n/).map((line) => {
    const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (!fence && mark) {
      fence = mark;
      return { text: line, fenced: true };
    }
    if (fence && mark && mark.startsWith(fence) && /^\s*(`+|~+)\s*$/.test(line)) {
      fence = '';
      return { text: line, fenced: true };
    }
    return { text: line, fenced: fence !== '' };
  });
};

const sectionLines = (text: string, name: string): Line[][] => {
  const found: Line[][] = [];
  let open: Line[] | undefined;
  for (const line of linesOf(text)) {
    if (!line.fenced && /^## /.test(line.text)) {
      open = new RegExp(`^## ${name}\\b`, 'i').test(line.text) ? [] : undefined;
      if (open) found.push(open);
    } else open?.push(line);
  }
  return found;
};

// The body of the first `## <name>` section, without its heading.
export const section = (text: string, name: string): string =>
  (sectionLines(text, name)[0] ?? []).map((l) => l.text).join('\n').trim();

// Drop bold, code marks and a list bullet, so `- **Review:** x` and `**Review**: x` read the same.
const plain = (line: string): string => line.replace(/[*`]/g, '').replace(/^\s*[-+]?\s*/, '').trimEnd();

export type Mode = 'micromanagement' | 'empowerment';
export const modeOf = (config: string): Mode | undefined => {
  for (const line of config.split(/\r?\n/)) {
    const mode = plain(line).match(/^Mode:\s*(micromanagement|empowerment)\b/i)?.[1].toLowerCase();
    if (mode === 'micromanagement' || mode === 'empowerment') return mode;
  }
  return undefined;
};

// Every tier the plan names. More than one means the plan was changed without removing the old tier.
export const tiersOf = (text: string): string[] => {
  const lines = sectionLines(text, 'Test plan').flat();
  const read = (from: Line[]): string[] => from.flatMap((l) => {
    const value = plain(l.text).match(/^Tier:\s*(.*)$/i)?.[1] ?? '';
    const tiers = value.match(/^(check|light|full)\b(?:\s*(?:->|→|=>|\/|\||to\b)\s*(check|light|full)\b)?/i);
    return tiers ? tiers.slice(1).filter(Boolean).map((t) => t.toLowerCase()) : [];
  });
  // A plan pasted as one code block is read too.
  const open = read(lines.filter((l) => !l.fenced));
  return [...new Set(open.length ? open : read(lines))];
};

// The last `Review:` line of `## Result`, with the lines it wraps onto.
export const reviewOf = (text: string): string | undefined => {
  const lines = sectionLines(text, 'Result').flat();
  let found: string | undefined;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].fenced) continue;
    const first = plain(lines[i].text).match(/^Review:\s*(.*)$/i)?.[1];
    if (first === undefined) continue;
    found = first;
    for (let next = lines[i + 1]; next && !next.fenced && next.text.trim(); next = lines[i + 1]) {
      const wrapped = /[;|,]\s*$/.test(found) || /^\s+[^\s*+-]/.test(next.text);
      if (!wrapped || /^#/.test(next.text)) break;
      found = `${found} ${plain(next.text).trim()}`;
      i++;
    }
  }
  return found?.trim();
};

export const reviewNotRun = (text: string): boolean => /^not run\b/i.test(reviewOf(text) ?? '');

const AXES = ['Standards', 'Spec', 'Impact', 'Adversary'];
const LENSES = /\b(timing|data|inputs|failure)\b/i;
const EVIDENCE = ['seen', 'undone', 'contained'];

// A field left as its `<template text>`, or holding nothing, is empty.
const isEmpty = (value: string): boolean => {
  const v = value.replace(/["'“”]/g, '').trim();
  return v === '' || /^<.*>$/.test(v);
};

const subagentProblem = (review: string, tier: string): string | undefined => {
  const [, axes = '', counts = ''] = review.split('|').map((f) => f.trim());
  const ran = new Set<string>();
  for (const item of axes.split(/,(?![^(]*\))/).map((a) => a.trim())) {
    const [, axis, note = ''] = item.match(/^(\w+)(?:\s*\(([^)]*)\))?$/) ?? [];
    if (!axis || !AXES.includes(axis) || /\b(no|not|none|skip\w*)\b/i.test(note)) return `Review: line has "${item}" where an axis that ran belongs`;
    if (axis === 'Adversary' && !LENSES.test(note)) return 'Review: line names no lens for Adversary';
    ran.add(axis);
  }
  const missing = AXES.filter((a) => !ran.has(a) && (tier === 'full' || a === 'Standards' || a === 'Spec'));
  if (missing.length) return `Review: line does not name ${missing.join(', ')}`;
  const n = counts.match(/^(\d+) act on, (\d+) fixed, (\d+) kept\b/i)?.slice(1).map(Number);
  if (!n) return 'Review: line does not end with "<n> act on, <n> fixed, <n> kept"';
  return n[0] === n[1] + n[2] ? undefined : `${n[0]} findings to act on, but ${n[1]} fixed and ${n[2]} kept`;
};

const evidenceProblem = (review: string, tier: string): string | undefined => {
  const missing = EVIDENCE.filter((key) => {
    const value = review.match(new RegExp(`(?:^|[;|,])\\s*${key}:\\s*([^;]*)`, 'i'))?.[1] ?? '';
    return isEmpty(value) || /^(yes|ok|true|n\/a|-)\W*$/i.test(value.trim());
  });
  return missing.length ? `tier ${tier} gives no evidence for ${missing.join(', ')}` : undefined;
};

// Why this ticket may not be delivered yet, or undefined when its review is recorded.
export const reviewProblem = (text: string, mode: Mode | undefined): string | undefined => {
  const review = reviewOf(text);
  if (review !== undefined && reviewNotRun(text)) return `review did not run (${review}): the user decides`;
  if (/^\*\*Type:\*\*\s*spike\b/m.test(text)) return undefined;
  const waiver = review?.match(/^waived by user:(.*)$/i)?.[1];
  if (waiver !== undefined) return isEmpty(waiver) ? 'the waiver does not quote the user' : undefined;

  const tiers = tiersOf(text);
  if (!tiers.length) return 'no Tier line in ## Test plan: add the one dev:test-plan gives (a ticket with no test is `Tier: check`)';
  if (tiers.length > 1) return `## Test plan names more than one tier (${tiers.join(', ')}): keep only the current one`;
  const [tier] = tiers;

  const typed = sectionLines(text, 'Result').flat().some((l) => !l.fenced && /^(Applied:.*\b)?skip: review: typed\b/i.test(plain(l.text)));
  if (typed && mode !== 'empowerment') return undefined;
  if (review === undefined) return `tier ${tier} has no Review: line in ## Result`;
  if (/^subagents\b/i.test(review)) return subagentProblem(review, tier);
  if (tier === 'full') return `tier full needs a review by subagents, found "${review}"`;
  if ((tier === 'light' && /^self\b/i.test(review)) || (tier === 'check' && /^(none|self)\b/i.test(review))) return evidenceProblem(review, tier);
  return `Review: line is not in a known form for tier ${tier}: "${review}"`;
};
