// The review gate: may this ticket be delivered? It reads three header lines of the ticket, each in a fixed form,
// and refuses anything else with the forms it accepts. Prose in the ticket is never interpreted.
//
//   **Tier:** full
//   **Contained:** no: the list route returns the same rows
//   **Review:** subagents: Standards, Spec, Impact, Adversary
//
// `test-plan` writes the first two; `implement-ticket` step 5 and `review-code` write the third.

export type Tier = 'check' | 'light' | 'full';
export type Mode = 'micromanagement' | 'empowerment' | 'unreadable';

const WRITE_PLAN = 'Step 2 of dev:test-plan writes the Tier and Contained lines';
const CONTAINED_FORMS = '`yes: <file:line of each caller, or the search that found none>` or `no: <what it reaches>`';
const REVIEW_FORMS = [
  '`subagents: <the axes that ran, from Standards, Spec, Impact, Adversary, in that order>`',
  '`self` (tier light)',
  '`none` (tier check)',
  '`typed` (micromanagement)',
  '`waived: <the user\'s words>`',
  '`not-run: <reason>`',
].join(', ');

// A `Mode` line that is there but not understood is reported, never taken for the default.
export const modeOf = (config: string): Mode | undefined => {
  const value = config.match(/^[\s*_-]*Mode\b[*_\s]*:(.*)$/m)?.[1];
  if (value === undefined) return undefined;
  const word = value.match(/^[\s*_`"']*(micromanagement|empowerment)(?![a-z])/i)?.[1].toLowerCase();
  return word === 'micromanagement' || word === 'empowerment' ? word : 'unreadable';
};

type Field = { value: string } | { problem: string };

// A header line, above the first `## `. Any spelling of it counts, so a stray second line cannot hide; only one form is valid.
const field = (text: string, name: string): Field => {
  const head = text.split(/^## /m)[0].split(/\r?\n/);
  const lines = head.filter((l) => new RegExp(`^[\\s*_\`-]*${name}[*_\`\\s]*:`, 'i').test(l));
  if (!lines.length) return { problem: `no **${name}:** line in the header` };
  if (lines.length > 1) return { problem: `${lines.length} ${name} lines in the header: keep one` };
  const value = lines[0].match(new RegExp(`^\\*\\*${name}:\\*\\*(.*)$`))?.[1].trim();
  if (value === undefined) return { problem: `write the header line as **${name}:** <value>, found "${lines[0].trim()}"` };
  return value === '' ? { problem: `**${name}:** is empty` } : { value };
};

// Text a person has to fill in: not empty, not dots, not the template.
const isFilled = (text: string): boolean => {
  const t = text.replace(/["'“”`]/g, '').trim();
  return /[\p{L}\p{N}]/u.test(t) && !/^<[^<>]*>$/.test(t);
};
const isEvidence = (text: string): boolean => isFilled(text) && !/^(yes|no|ok|true|none|n\/a)\W*$/i.test(text.trim());

// The reason a review did not run, from any spelling of `not-run`, so the stop is never missed.
// A sentence that goes on after the words ("not run by default") is prose, not a stop.
export const notRunReason = (text: string): string | undefined => {
  const head = text.split(/^## /m)[0];
  const stop = head.match(/^[ \t*_`-]*Review[*_` \t]*:[ \t*_`]*not[- ]run[ \t*_`]*(?:[:(–—-](.*))?\r?$/im);
  return stop ? stop[1]?.trim() || 'no reason given' : undefined;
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

const AXES = ['Standards', 'Spec', 'Impact', 'Adversary'];

const subagentProblem = ({ axes, tier, contained }: { axes: string; tier: Tier; contained: boolean }): string | undefined => {
  const ran = axes.split(', ');
  if (AXES.filter((a) => ran.includes(a)).join(', ') !== axes) return `"subagents: ${axes}" is not a list of ${AXES.join(', ')}, in that order`;
  const needed = AXES.filter((a) => a === 'Standards' || a === 'Spec' || (tier === 'full' && (a === 'Adversary' || !contained)));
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
export const reviewProblem = ({ text, mode }: { text: string; mode: Mode | undefined }): string | undefined => {
  const stopped = notRunReason(text);
  if (stopped) return `review did not run (${stopped}): the user decides`;
  if (/^\*\*Type:\*\*\s*spike\b/m.test(text.split(/^## /m)[0])) return undefined;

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
  if (review === 'typed') {
    if (mode === 'unreadable') return 'the Mode line of the config is not readable, so `typed` cannot be accepted';
    return mode === 'empowerment' ? '`typed` is for micromanagement: under empowerment the agent runs the review' : undefined;
  }
  if ((review === 'none' && tier === 'check') || (review === 'self' && tier !== 'full')) return undefined;
  return `"${review}" is not a review for tier ${tier}. Forms: ${REVIEW_FORMS}`;
};
