import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brief, openIssues, overview, readNotes, readRequirements, section } from '../skills/session-progress/scripts/state.mts';
import { modeOf, reviewProblem } from '../skills/session-progress/scripts/review-line.mts';

const STATE = join(import.meta.dirname, '../skills/session-progress/scripts/state.mts');

type T = { id: string; nn: string; epic?: string; type?: string; status?: string; req?: string; blocked?: string; ticked?: boolean; result?: string };

const ticket = (t: T): string => `# ${t.id}: Title of ${t.id}

**Type:** ${t.type ?? 'feature'}
**Parent:** ${t.epic ?? 'sync'}
**Requirements:** ${t.req ?? 'none'}
**Blocked by:** ${t.blocked ?? 'None (can start immediately)'}
**Status:** ${t.status ?? 'ready'}
**New infrastructure:** none
**Files:** src/sync.ts
**Proof:** npm test passes
**Step:** build

**What to build:** the behaviour of ${t.id}.

- [${t.ticked ? 'x' : ' '}] It works
- [ ] It keeps working

## Test plan

- [ ] not a criterion

## Result
${t.result ?? ''}
`;

const SPEC = `# Demo: spec index

## Requirements
| ID | Where in the source | Status |
|---|---|---|
| R1.1 | Phase 1, "Receive" | ✅ |
| R1.2 | Phase 1, "Dedupe" | ✅ D-1 (was ⚠️ O-1) |
| R1.3 | Phase 1, "Export" | ✅ |
| R2.1 | Phase 2, "Limit" | ⚠️ O-2 |

## Epics
| Epic | Requirements | Status |
|---|---|---|
| sync | R1.1 R1.2 | cut |

## Open points
- ✅ O-1: settled by D-1.
- ⚠️ O-2: the limit. Owed by product.
`;

const NOTES = `# Notes
D-1 | 2026-01-01 | decision | T-2, R1.2 | Dedupe by id: simplest. Rejected: hash. By: user
I-1 | 2026-01-02 | issue | T-1 | ECONNRESET :: flaky port
F-1 | 2026-01-02 | fix | T-1 | for I-1: new port per test (unconfirmed)
I-2 | 2026-01-03 | issue | T-2 | database is locked :: second writer
F-1 | 2026-01-04 | fix | T-1 | for I-1: new port per test (confirmed)
N-1 | 2026-01-04 | note | gotcha | use a quoted glob with node --test
N-2 | 2026-01-05 | note | T-12 | belongs to another ticket
`;

const repo = (tickets: T[]): string => {
  const root = mkdtempSync(join(tmpdir(), 'state-'));
  const work = join(root, '.work');
  mkdirSync(join(root, 'docs/agents'), { recursive: true });
  writeFileSync(join(root, 'docs/agents/workflow.md'), '- **Mode**: `empowerment`. x\n- **Storage**: `in-repo`\n- **Delivery**: `commit`\n');
  for (const t of tickets) {
    const dir = join(work, 'tickets', t.epic ?? 'sync');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${t.nn}-${t.id}-slug.md`), ticket(t));
  }
  writeFileSync(join(work, 'spec-index.md'), SPEC);
  writeFileSync(join(work, 'notes.md'), NOTES);
  return work;
};

test('notes: the last line with an id is its state, and a confirmed fix closes its issue', () => {
  const notes = readNotes(NOTES);
  assert.equal(notes.filter((n) => n.id === 'F-1').length, 1);
  assert.match(notes.find((n) => n.id === 'F-1')!.text, /\(confirmed\)/);
  assert.deepEqual(openIssues(notes).map((n) => n.id), ['I-2']);
  const loose = readNotes('I-7 | 2026-01-01 | issue | T-3 :: four cells only\nF-7 | 2026-01-02 | fix | T-3 | for I-7: retry (confirmed: reran twice)\n');
  assert.equal(loose.length, 2);
  assert.deepEqual(openIssues(loose), []);
});

test('requirements come from the requirement table only, and a section stops at the next heading', () => {
  assert.deepEqual(readRequirements(SPEC).map((r) => r.code), ['R1.1', 'R1.2', 'R1.3', 'R2.1']);
  assert.equal(section(SPEC, 'Open points').split('\n').length, 2);
  assert.equal(section(SPEC, 'Missing'), '');
});

test('overview: counts, resume first, frontier, blocked, uncut and open requirements', () => {
  const work = repo([
    { id: 'T-1', nn: '01', status: 'done', req: 'R1.1', result: 'Verdict: VERIFIED' },
    { id: 'T-2', nn: '02', status: 'in-progress', req: 'R1.2', blocked: 'T-1' },
    { id: 'T-3', nn: '03', blocked: 'T-2' },
    { id: 'T-4', nn: '04' },
    { id: 'T-5', nn: '05', type: 'spike', status: 'waiting' },
  ]);
  const out = overview(work);
  assert.match(out, /Config: Mode empowerment · Delivery commit · Storage in-repo/);
  assert.match(out, /Tickets: 1 done, 1 in-progress, 2 ready, 1 waiting/);
  assert.match(out, /In progress:\n- T-2 Title of T-2 .* Step: build · 2\/2 criteria open/);
  assert.match(out, /Ready:\n- T-4 /);
  assert.match(out, /Blocked:\n- T-3 by T-2 \(in-progress\)/);
  assert.match(out, /Waiting on an outside answer:\n- T-5 /);
  assert.match(out, /Decided, no ticket yet: R1\.3\n/);
  assert.match(out, /Open requirements:\n- R2\.1 ⚠️ O-2/);
  assert.match(out, /Open points:\n- ⚠️ O-2/);
  assert.doesNotMatch(out, /O-1: settled/);
  assert.match(out, /Open issues:\n- I-2 /);
  assert.doesNotMatch(out, /Looks wrong/);
  assert.match(out, /Next: implement-ticket T-2 \(resume at Step: build\)/);
});

test('overview: next is the frontier, then cutting, and a done ticket without a verdict looks wrong', () => {
  const ready = overview(repo([{ id: 'T-1', nn: '01', status: 'done', req: 'R1.1', result: 'NOT VERIFIED' }, { id: 'T-2', nn: '02' }]));
  assert.match(ready, /Next: implement-ticket T-2\n?$/);
  assert.match(ready, /Looks wrong:\n- T-1 is done but its Result has no VERIFIED verdict/);
  const cut = overview(repo([{ id: 'T-1', nn: '01', status: 'done', req: 'R1.1', result: 'VERIFIED' }]));
  assert.match(cut, /Next: plan-tickets/);
});

test('brief: the ticket, its blockers, open criteria, requirement lines and only the notes that bind it', () => {
  const work = repo([
    { id: 'T-1', nn: '01', status: 'done', req: 'R1.1', result: 'VERIFIED' },
    { id: 'T-2', nn: '02', status: 'in-progress', req: 'R1.2', blocked: 'T-1', ticked: true, result: 'ASK: order -> by id' },
  ]);
  const out = brief(work, 't-2')!;
  assert.match(out, /^# T-2: Title of T-2/);
  assert.match(out, /Blocked by: T-1 \(done\)/);
  assert.match(out, /Criteria \(1 open of 2\)/);
  assert.match(out, /- R1\.2 ✅ D-1 \(was ⚠️ O-1\): Phase 1, "Dedupe"/);
  assert.match(out, /Notes for this ticket:\n- D-1 .*\n- I-2 /);
  assert.match(out, /Repo facts:\n- N-1 /);
  assert.doesNotMatch(out, /N-2|I-1 /);
  assert.match(out, /Result so far:\nASK: order -> by id/);
  assert.equal(brief(work, 'T-99'), undefined);
});

const ALL = 'subagents: Standards, Spec, Impact, Adversary';
const REACHES = 'no: the list route returns the same rows';
const ALONE = 'yes: rg "exportCsv" src finds no caller';
type Gate = { tier?: string; contained?: string; review?: string; extra?: string; body?: string; mode?: 'micromanagement' | 'empowerment' | 'unreadable' };
const gated = ({ tier = 'full', contained = REACHES, review = ALL, extra = '', body = '' }: Gate): string =>
  `# T-1: x\n\n**Type:** feature\n**Tier:** ${tier}\n**Contained:** ${contained}\n**Review:** ${review}\n${extra}\n- [x] It works\n\n## Test plan\n\n## Result\n${body}\n`;
const gate = (g: Gate): string => reviewProblem({ text: gated(g), mode: g.mode ?? 'empowerment' }) ?? 'yes';

test('review gate: which axes a full ticket needs follows Contained', () => {
  assert.equal(gate({}), 'yes');
  assert.equal(gate({ contained: ALONE, review: 'subagents: Standards, Spec, Adversary' }), 'yes');
  assert.equal(gate({ contained: ALONE }), 'yes');
  assert.match(gate({ review: 'subagents: Standards, Spec, Adversary' }), /Impact did not run: tier full with \*\*Contained:\*\* no/);
  assert.match(gate({ contained: ALONE, review: 'subagents: Standards, Spec' }), /Adversary did not run/);
});

test('review gate: only the fixed forms pass', () => {
  for (const review of [
    '', 'self', 'none', 'typed', 'inline', 'subagents', 'Subagents: Standards, Spec, Impact, Adversary',
    'subagents unavailable, reviewed inline: Standards, Spec, Impact, Adversary',
    'subagents: Standards, Spec, Impact (inline), Adversary', `${ALL} | Adversary not run`,
    'waived: <the user\'s words>', 'waived: ""', 'waived: ...', 'not-run: no Agent tool', 'NOT RUN: no Agent tool',
    '<added by /dev:implement-ticket; leave empty>', 'not-run:', 'not-run',
  ]) assert.notEqual(gate({ review }), 'yes', review);
  for (const review of ['waived: "cứ merge đi"', 'waived: "ok"', 'waived: yes']) assert.equal(gate({ review }), 'yes', review);
  assert.equal(gate({ tier: 'light', contained: ALONE, review: 'subagents: Standards, Spec, Impact' }), 'yes');
  assert.match(gate({ review: 'subagents: Spec, Standards, Impact, Adversary' }), /in that order/);
  for (const tier of ['light, raised to full', 'light -> full', 'Full', '<check | light | full>']) assert.match(gate({ tier }), /Tier:\*\* is check/, tier);
  for (const contained of ['yes', 'yes: ...', 'yes: <file:line of each caller, or the search that found none>', 'no', 'no: no'])
    assert.match(gate({ contained }), /Contained:\*\* is/, contained);
});

test('review gate: a second header line in any spelling is refused, and prose or fences below are not read', () => {
  assert.match(gate({ extra: '**Review**: not-run: x' }), /did not run/);
  assert.match(gate({ extra: 'Review: self' }), /2 Review lines/);
  assert.match(gate({ review: 'not-run:', extra: '\n**What to build:** the thing.' }), /did not run \(no reason given\)/);
  assert.match(gate({ extra: 'Review: not run by default, until a manager opens it.' }), /2 Review lines/);
  assert.match(gate({ extra: '- **Tier**: light' }), /2 Tier lines/);
  assert.equal(gate({ body: '```npm test``` passed\nReview: pending moderation\n```\n## Changelog\nTier: light' }), 'yes');
  assert.equal(reviewProblem({ text: gated({}).replace(/\n/g, '\r\n'), mode: 'empowerment' }), undefined);
});

test('review gate: check and light need Contained yes; typed is for micromanagement; a spike needs nothing', () => {
  assert.equal(gate({ tier: 'check', contained: ALONE, review: 'none' }), 'yes');
  assert.equal(gate({ tier: 'light', contained: 'yes: src/<Banner>.tsx:4', review: 'self' }), 'yes');
  assert.match(reviewProblem({ text: gated({ tier: 'light', contained: ALONE, review: 'self' }), mode: undefined })!, /empowerment/);
  assert.match(reviewProblem({ text: gated({ tier: 'light', contained: ALONE, review: 'self' }), mode: 'unreadable' })!, /empowerment/);
  assert.equal(gate({ tier: 'light', contained: ALONE, review: 'subagents: Standards, Spec' }), 'yes');
  assert.match(gate({ tier: 'check', review: 'none' }), /the tier is full/);
  assert.match(gate({ tier: 'light', contained: ALONE, review: 'none' }), /not a review for tier light/);
  assert.equal(gate({ review: 'typed', mode: 'micromanagement' }), 'yes');
  assert.match(gate({ review: 'typed', mode: 'unreadable' }), /not readable/);
  assert.equal(reviewProblem({ text: '# T-1: x\n\n**Type:** spike\n', mode: 'empowerment' }), undefined);
  assert.match(reviewProblem({ text: '# T-1: x\n\n**Type:** task\n', mode: 'empowerment' })!, /no \*\*Tier:\*\* line/);
});

test('mode: read from any plain, bold or code form; a line it cannot read is not the default', () => {
  for (const line of ['- **Mode**: `empowerment`. x', '- **Mode:** `empowerment`', 'Mode: Empowerment', '**Mode**: _empowerment_', 'Mode: "empowerment"']) assert.equal(modeOf(line), 'empowerment', line);
  assert.equal(modeOf('- **Mode**: `<micromanagement | empowerment>`'), 'unreadable');
  assert.equal(modeOf('- **Delivery**: `pr`'), undefined);
});

test('review gate: not-run stops every delivery and every next step until it is resolved', () => {
  const work = repo([{ id: 'T-1', nn: '01', status: 'done', result: 'VERIFIED' }, { id: 'T-2', nn: '02', status: 'in-progress' }, { id: 'T-3', nn: '03' }]);
  const put = (nn: string, id: string, status: string, review: string): void =>
    writeFileSync(join(work, 'tickets/sync', `${nn}-${id}-slug.md`), ticket({ id, nn, status, result: 'VERIFIED' }).replace('**Step:** build', `**Step:** review\n**Tier:** full\n**Contained:** ${REACHES}\n**Review:** ${review}`)
      .replace('- [ ] It keeps working\n', '').replace('- [ ] It works', '- [x] It works').replace('**Step:**', '**Base:** abc1234\n**Baseline:** green\n**Step:**')
      .replace('- [ ] not a criterion', 'Seams: a\nBaseline: b\n\n| What | Kind | Proof | Source |\n|---|---|---|---|\n| a | api | t | spec |')
      .replace('## Result\nVERIFIED', '## Result\nProof: `node -e 0` -> pass 1\nAble to fail: seen red\nVerdict: VERIFIED\nFindings: 0 act on, 0 fixed, 0 kept\nApplied: test-plan'));
  const deliver = (id: string) => spawnSync(process.execPath, [STATE, work, '--can-deliver', id], { encoding: 'utf8' });
  put('01', 'T-1', 'done', 'not-run: Agent tool denied');
  put('02', 'T-2', 'in-progress', ALL);
  mkdirSync(join(work, 'reviews'), { recursive: true });
  writeFileSync(join(work, 'reviews/T-2.md'), '# Review T-2\n');
  assert.match(overview(work), /Next: stopped: the review of T-1 did not run \(Agent tool denied\)/);
  assert.match(brief(work, 'T-1')!, /STOP: work is stopped: the review of T-1/);
  assert.equal(deliver('T-2').status, 1);
  assert.match(deliver('T-2').stderr, /review of T-1 did not run/);
  put('01', 'T-1', 'done', 'waived: ship it');
  assert.equal(deliver('T-2').status, 0);
  assert.match(overview(work), /Next: implement-ticket T-2/);
  put('01', 'T-1', 'dropped', 'not-run: x');
  assert.equal(deliver('T-2').status, 0);
  const odd = join(work, 'tickets/sync/PROJ_9.md');
  writeFileSync(odd, '# PROJ-9: x\n\n**Status:** in-progress\n**Review:** not-run: no tool\n');
  assert.match(deliver('T-2').stderr, /review of PROJ_9 did not run/);
  assert.match(overview(work), /Next: stopped: the review of PROJ_9/);
  writeFileSync(odd, '# PROJ-9: x\n');
  for (const args of [[work, '--can-deliver', 'T-2', 'T-3'], [work, '--can-deliver=T-2'], ['--can-deliver=T-2']])
    assert.equal(spawnSync(process.execPath, [STATE, ...args], { encoding: 'utf8' }).status, 1, args.join(' '));
  assert.equal(deliver('T-99').status, 1);
  assert.equal(deliver('').status, 1);
});

test('overview: full tickets without a recorded review, old ones included, and those left to the user', () => {
  const work = repo([{ id: 'T-1', nn: '01', status: 'done', result: 'VERIFIED' }]);
  const file = join(work, 'tickets/sync/01-T-1-slug.md');
  const base = ticket({ id: 'T-1', nn: '01', status: 'done', result: 'VERIFIED' });
  writeFileSync(file, base.replace('- [ ] not a criterion', 'Tier: full'));
  assert.match(overview(work), /tier full, in-review or done with no recorded subagent review.*: T-1/);
  writeFileSync(file, base.replace('**Step:** build', `**Tier:** full\n**Contained:** ${REACHES}\n**Review:** typed`));
  assert.match(overview(work), /with no recorded subagent review.*: T-1/);
  writeFileSync(join(work, '../docs/agents/workflow.md'), '- **Mode**: `micromanagement`\n');
  assert.match(overview(work), /Your review, not done yet:\n- review-code T-1/);
  assert.doesNotMatch(overview(work), /Looks wrong/);
  writeFileSync(file, base.replace('**Step:** build', `**Tier:** light\n**Contained:** ${ALONE}\n**Review:** typed`));
  assert.match(overview(work), /Your review, not done yet:\n- review-code T-1/);
});

test('delivery: an id shared by two tickets is refused', () => {
  const run = spawnSync(process.execPath, [STATE, repo([{ id: 'T-1', nn: '01' }, { id: 'T-1', nn: '01', epic: 'tracked' }]), '--can-deliver', 'T-1'], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /2 tickets have this id/);
});

test('scripts run from a symlinked skills folder', () => {
  const work = repo([{ id: 'T-1', nn: '01' }]);
  const link = join(work, '../skills');
  symlinkSync(join(import.meta.dirname, '../skills'), link);
  const run = (...args: string[]) => spawnSync(process.execPath, args, { encoding: 'utf8' });
  const gateRun = run(join(link, 'session-progress/scripts/state.mts'), work, '--can-deliver', 'T-1');
  assert.equal(gateRun.status, 1);
  assert.match(gateRun.stderr, /can-deliver: T-1: NO/);
  assert.match(run(join(link, 'plan-tickets/scripts/check-tickets.mts'), join(work, 'tickets')).stdout, /check-tickets: /);
});

test('tracker tickets: GH-12 is read, a bare number is reported', () => {
  const work = repo([{ id: 'GH-12', nn: '01', epic: 'tracked' }]);
  assert.match(overview(work), /Ready:\n- GH-12 /);
  writeFileSync(join(work, 'tickets/tracked/13-export.md'), ticket({ id: '#13', nn: '01' }));
  assert.match(overview(work), /Looks wrong:\n- .*13-export\.md is not read as a ticket: .*GH-12/);
  assert.match(spawnSync(process.execPath, [STATE, work, '--can-deliver', '13'], { encoding: 'utf8' }).stderr, /no ticket file.*13-export\.md/);
});

test('overview: a ticket in review does not hide the ready one, and is next only when nothing is ready', () => {
  const review = [{ id: 'T-1', nn: '01', status: 'in-review' }, { id: 'T-2', nn: '02', status: 'in-review' }];
  const out = overview(repo([...review, { id: 'T-3', nn: '03' }]));
  assert.match(out, /Next: implement-ticket T-3$/);
  assert.match(out, /In review, .*:\n- T-1 .*\n- T-2 /);
  assert.doesNotMatch(out, /at once|In progress:/);
  assert.match(overview(repo([...review, { id: 'T-3', nn: '03', blocked: 'T-1' }])), /Next: implement-ticket T-1 \(in review/);
});

test('full spec: its stories count as requirements, and an uncut epic is next', () => {
  const work = repo([{ id: 'T-1', nn: '01', status: 'done', req: 'R1.1', result: 'VERIFIED' }]);
  writeFileSync(join(work, 'spec-index.md'), '## Epics\n- a: R1.1. done. T-1\n- b: R1.2. not cut.\n');
  assert.match(overview(work), /Next: plan-tickets \(an epic is not cut yet\)/);
  const spec = (points: string): void => writeFileSync(join(work, 'spec.md'), `## User Stories\n\nR1.1. As a user, I log in\n\nR1.2. As a user, I export\n\n## Open Points\n\n${points}\n`);
  spec('- none');
  assert.match(overview(work), /Decided, no ticket yet: R1\.2\n[^]*Next: plan-tickets \(decided/);
  assert.match(brief(work, 'T-1')!, /- R1\.1 ✅: As a user, I log in/);
  spec('- Which format for R1.2? Owed by product.');
  assert.match(overview(work), /Open points:\n- Which format[^]*Next: nothing left to work: what remains waits/);
  rmSync(join(work, 'spec-index.md'));
  spec('- ✅ R1.2 is CSV.');
  assert.match(overview(work), /Decided, no ticket yet: R1\.2/);
});
