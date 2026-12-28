// The review gate: may this ticket be delivered? It reads header lines from the ticket's metadata block,
// each in a fixed form, and refuses anything else with the forms it accepts. Prose in the ticket is never interpreted.
//
//   **Tier:** full
//   **Contained:** no: the list route returns the same rows
//   **Review:** subagents: Standards, Spec, Impact, Adversary
//
// `test-plan` writes the first two; `implement-ticket` step 5 and `review-code` write the third.
import { header, isTemplatePlaceholder, metaBlock } from '../../plan-tickets/scripts/check-tickets.mts';

export type Tier = 'check' | 'light' | 'full';
export type Mode = 'micromanagement' | 'empowerment' | 'unreadable';

const WRITE_PLAN = 'Step 2 of test-plan writes the Tier and Contained lines';
const CONTAINED_FORMS = '`yes: <file:line of each caller, or the search that found none>` or `no: <what it reaches>`';
const REVIEW_FORMS = [
  '`subagents: <the axes that ran, from Standards, Spec, Impact, Adversary, in that order>`',
  '`self` (tier light)',
  '`none` (tier check)',
  '`typed` (micromanagement, until the user has reviewed)',
  '`by user: <their words that they reviewed it>`',
  '`waived: <the user\'s words>`',
  '`not-run: <reason>`',
].join(', ');

// A `Mode` line that is there but not understood is reported, never taken for the default.
// Prefers an explicit `**Mode**:` config line over earlier prose bullets mentioning `Mode:`.
export const modeOf = (config: string): Mode | undefined => {
  const lines = config.split(/\r?\n/);
  const bold = lines.find((l) => /^[\s-]*\*\*Mode:?\*\*[\s:]/i.test(l));
  const raw = bold ?? lines.find((l) => /^[\s*_-]*Mode\b[*_\s]*:/i.test(l));
  if (!raw) return undefined;
  const value = raw.slice(raw.indexOf(':') + 1);
  const word = value.match(/^[\s*_`"']*(micromanagement|empowerment)(?![a-z])/i)?.[1].toLowerCase();
  return word === 'micromanagement' || word === 'empowerment' ? word : 'unreadable';
};

type Field = { value: string } | { problem: string };

// A header line in the metadata block (above `**What to build:**`, criteria, and `## `, outside code fences).
const field = (text: string, name: string): Field => {
  const lines = metaBlock(text).split('\n');
  const matches = lines.filter((l) => new RegExp(`^[\\s*_\`-]*${name}[*_\`\\s]*:`, 'i').test(l));
  if (!matches.length) return { problem: `no **${name}:** line in the header` };
  if (matches.length > 1) return { problem: `${matches.length} ${name} lines in the header: keep one` };
  const value = matches[0].match(new RegExp(`^\\*\\*${name}:\\*\\*(.*)$`))?.[1].trim();
  if (value === undefined) return { problem: `write the header line as **${name}:** <value>, found "${matches[0].trim()}"` };
  return value === '' ? { problem: `**${name}:** is empty` } : { value };
};

// Only a genuine single `**Type:** spike` header in the metadata block counts as a spike (blocks shadow spikes in prose/fences).
export const isSpike = (text: string): boolean => {
  const f = field(text, 'Type');
  return 'value' in f && f.value === 'spike';
};

// Text a person has to fill in: not empty, not dots, not `<placeholder>` or `<file>:<line>`.
const isFilled = (text: string): boolean => {
  const t = text.replace(/["'“”`]/g, '').trim();
  return /[\p{L}\p{N}]/u.test(t) && !isTemplatePlaceholder(t);
};
const isEvidence = (text: string): boolean => isFilled(text) && !/^(yes|no|ok|true|none|n\/a)\W*$/i.test(text.trim());

// The reason a review did not run, from any spelling of `not-run` in the metadata block, so the stop is never missed
// and prose bullets in `What to build` or criteria never trigger false halts.
export const notRunReason = (text: string): string | undefined => {
  const meta = metaBlock(text);
  const stop = meta.match(/^[ \t*_`-]*Review[*_` \t]*:[ \t*_`]*(?:not-run(?:[ \t*_`]*[:(–—-](.*)|[ \t]+(.+))?|not run[ \t*_`]*(?:[:(–—-](.*))?)\r?$/im);
  if (!stop) return undefined;
  const reason = (stop[1] ?? stop[2] ?? stop[3] ?? '').replace(/\)\s*$/, '').trim();
  return reason || 'no reason given';
};

export const tierOf = (text: string): Tier | undefined => {
  const tier = field(text, 'Tier');
  const value = 'value' in tier ? tier.value : undefined;
  return value === 'check' || value === 'light' || value === 'full' ? value : undefined;
};

// The user reviews this one by hand and has not done so yet.
export const isTyped = (text: string): boolean => {
  const review = field(text, 'Review');
  return 'value' in review && review.value === 'typed';
};

export const AXES = ['Standards', 'Spec', 'Impact', 'Adversary'] as const;

export const requiredAxes = ({ tier, contained }: { tier: Tier; contained: boolean }): string[] =>
  AXES.filter((a) => a === 'Standards' || a === 'Spec' || (tier === 'full' && (a === 'Adversary' || !contained)));

const subagentProblem = ({ axes, tier, contained }: { axes: string; tier: Tier; contained: boolean }): string | undefined => {
  const ran = axes.split(', ');
  if (AXES.filter((a) => ran.includes(a)).join(', ') !== axes) return `"subagents: ${axes}" is not a list of ${AXES.join(', ')}, in that order`;
  const needed = requiredAxes({ tier, contained });
  const missing = needed.filter((a) => !ran.includes(a));
  return missing.length ? `${missing.join(', ')} did not run: tier ${tier} with **Contained:** ${contained ? 'yes' : 'no'} needs ${needed.join(', ')}` : undefined;
};

// What is wrong with the Tier and Contained lines, or undefined when both hold.
export const planProblem = (text: string): string | undefined => {
  const tierField = field(text, 'Tier');
  if ('problem' in tierField) return `${tierField.problem}. ${WRITE_PLAN}`;
  const tier = tierOf(text);
  if (!tier) return `**Tier:** is check, light or full and nothing else, found "${tierField.value}"`;

  const containedField = field(text, 'Contained');
  if ('problem' in containedField) return `${containedField.problem}. ${WRITE_PLAN}`;
  const [, answer, reason] = containedField.value.match(/^(yes|no): (.*)$/) ?? [];
  if (!answer || !isEvidence(reason)) return `**Contained:** is ${CONTAINED_FORMS}, found "${containedField.value}"`;
  return tier !== 'full' && answer === 'no' ? `tier ${tier} needs **Contained:** yes; with no, the tier is full` : undefined;
};

// Why this ticket may not be delivered yet, or undefined when its review is recorded.
export const reviewProblem = ({ text, mode, closing = false }: { text: string; mode: Mode | undefined; closing?: boolean }): string | undefined => {
  const stopped = notRunReason(text);
  if (stopped) return `review did not run (${stopped}): the user decides`;
  const typeField = field(text, 'Type');
  if ('problem' in typeField && /lines in the header/.test(typeField.problem)) return typeField.problem;
  if (isSpike(text)) return undefined;

  const badPlan = planProblem(text);
  if (badPlan) return badPlan;
  const tier = tierOf(text)!;
  const containedField = field(text, 'Contained');
  const contained = 'value' in containedField && containedField.value.startsWith('yes: ');

  const reviewField = field(text, 'Review');
  if ('problem' in reviewField) return `${reviewField.problem}. Forms: ${REVIEW_FORMS}`;
  const review = reviewField.value;
  if (review.startsWith('subagents: ')) return subagentProblem({ axes: review.slice('subagents: '.length), tier, contained });
  if (review.startsWith('waived: ')) return isFilled(review.slice('waived: '.length)) ? undefined : 'the waiver does not quote the user';
  if (review.startsWith('by user: ')) return isEvidence(review.slice('by user: '.length)) ? undefined : '`by user:` does not quote the user saying they reviewed it';
  if (review === 'typed') {
    if (mode === 'unreadable') return 'the Mode line of the config is not readable, so `typed` cannot be accepted';
    if (mode === 'empowerment') return '`typed` is for micromanagement: under empowerment the agent runs the review';
    if (closing) return '`typed` means the user has not reviewed this ticket yet. Ask them: when they say they reviewed it, write `**Review:** by user: <their words>`; otherwise run review-code or record their waiver';
    return undefined;
  }
  if (review === 'none' && tier === 'check') return undefined;
  if (review === 'self' && tier !== 'full') {
    // Mode decides who may review at delivery. A ticket already delivered is not judged again by a later Mode.
    if (!closing && mode !== 'empowerment') return '`self` is for empowerment: with micromanagement, missing, or unreadable Mode write `typed` or run review-code';
    return undefined;
  }
  return `"${review}" is not a review for tier ${tier}. Forms: ${REVIEW_FORMS}`;
};

export const containedOf = (text: string): boolean => header(metaBlock(text), 'Contained')?.startsWith('yes: ') ?? false;
