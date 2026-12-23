import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brief, openIssues, overview, readNotes, readRequirements } from '../skills/session-progress/state.mts';
import { modeOf, reviewProblem, section } from '../skills/session-progress/review-line.mts';

const STATE = join(import.meta.dirname, '../skills/session-progress/state.mts');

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
D-1 | 2026-01-01 | decision | T-2, R1.2 | Dedupe by id: simplest. Rejected: hash.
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
  assert.match(out, /Next: \/dev:implement-ticket T-2 \(resume at Step: build\)/);
});

test('overview: next is the frontier, then cutting, and a done ticket without a verdict looks wrong', () => {
  const ready = overview(repo([{ id: 'T-1', nn: '01', status: 'done', req: 'R1.1', result: 'NOT VERIFIED' }, { id: 'T-2', nn: '02' }]));
  assert.match(ready, /Next: \/dev:implement-ticket T-2\n?$/);
  assert.match(ready, /Looks wrong:\n- T-1 is done but its Result has no VERIFIED verdict/);
  const cut = overview(repo([{ id: 'T-1', nn: '01', status: 'done', req: 'R1.1', result: 'VERIFIED' }]));
  assert.match(cut, /Next: \/dev:plan-tickets/);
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

const reviewed = (tier: string, result: string): string => `# T-1: x\n\n## Test plan\nTier: ${tier}\n\n## Result\n${result}\n`;
const FULL = 'Review: subagents | Standards, Spec, Impact, Adversary (Failure, Data) | 3 act on, 2 fixed, 1 kept';

test('review gate: tier full passes only on a subagent review with every axis, or a waiver by the user', () => {
  assert.equal(reviewProblem(reviewed('full', FULL), 'empowerment'), undefined);
  assert.equal(reviewProblem(reviewed('full', `- **${FULL.replace('Review:', 'Review:**')}`), 'empowerment'), undefined);
  assert.equal(reviewProblem(reviewed('full', 'Review: waived by user: "ship it"'), 'empowerment'), undefined);
  assert.match(reviewProblem(reviewed('full', 'Applied: dev:review-code (run inline, no subagents)'), 'empowerment')!, /no Review: line/);
  assert.match(reviewProblem(reviewed('full', 'Review: inline, no subagents'), 'empowerment')!, /needs a review by subagents/);
  assert.match(reviewProblem(reviewed('full', 'Review: self | seen: a; undone: b; contained: c'), 'empowerment')!, /needs a review by subagents/);
  assert.match(reviewProblem(reviewed('full', 'Review: subagents | Standards, Spec | 0 act on'), 'empowerment')!, /Impact, Adversary/);
  assert.match(reviewProblem(reviewed('full', 'Review: waived by user:'), 'empowerment')!, /does not quote the user/);
});

test('review gate: NOT RUN blocks in both modes until a later line replaces it', () => {
  const stop = 'Review: NOT RUN: Agent tool denied';
  assert.match(reviewProblem(reviewed('full', stop), 'empowerment')!, /did not run/);
  assert.match(reviewProblem(reviewed('full', `skip: review: typed\n${stop}`), 'micromanagement')!, /did not run/);
  assert.equal(reviewProblem(reviewed('full', `${stop}\n${FULL}`), 'empowerment'), undefined);
});

test('review gate: light needs its evidence, check too, typed counts only under micromanagement', () => {
  assert.equal(reviewProblem(reviewed('light', 'Review: self | seen: the label; undone: no stored data; contained: src/a.ts:4'), 'empowerment'), undefined);
  assert.match(reviewProblem(reviewed('light', 'Review: self | seen: the label; undone: ; contained: src/a.ts:4'), 'empowerment')!, /evidence for undone/);
  assert.equal(reviewProblem(reviewed('check', 'Review: none | seen: the build; undone: docs only; contained: rg found no caller'), 'empowerment'), undefined);
  assert.equal(reviewProblem(reviewed('full', 'skip: review: typed'), 'micromanagement'), undefined);
  assert.match(reviewProblem(reviewed('full', 'skip: review: typed'), 'empowerment')!, /no Review: line/);
  assert.match(reviewProblem('# T-1: x\n\n## Result\n', 'empowerment')!, /no Tier line/);
});

test('review gate: the overview and the exit code show a stopped or missing review', () => {
  const work = repo([{ id: 'T-1', nn: '01', status: 'in-progress' }, { id: 'T-2', nn: '02' }, { id: 'T-3', nn: '03', status: 'done' }]);
  const put = (nn: string, id: string, status: string, result: string): void =>
    writeFileSync(join(work, 'tickets/sync', `${nn}-${id}-slug.md`), ticket({ id, nn, status, result }).replace('- [ ] not a criterion', 'Tier: full'));
  const gate = (id: string) => spawnSync(process.execPath, [STATE, work, '--can-deliver', id], { encoding: 'utf8' });
  put('01', 'T-1', 'in-progress', 'Review: NOT RUN: Agent tool denied');
  put('03', 'T-3', 'done', 'VERIFIED');
  const out = overview(work);
  assert.match(out, /Next: stopped: T-1 has no review/);
  assert.match(out, /Looks wrong:\n- tier full, in-review or done with no recorded subagent review .*: T-3/);
  assert.equal(gate('T-1').status, 1);
  assert.equal(gate('T-99').status, 1);
  put('01', 'T-1', 'in-progress', FULL);
  assert.equal(gate('T-1').status, 0);
  assert.match(gate('T-1').stdout, /T-1: yes/);
});

const SELF = 'Review: self | seen: the label; undone: no stored data; contained: src/a.ts:4';
const gateOf = (plan: string, result: string): string =>
  reviewProblem(`# T-1: x\n\n## Test plan (added by /dev:implement-ticket)\n${plan}\n\n## Result\n${result}\n`, 'empowerment') ?? 'yes';

test('review gate: a line that says an axis did not run, or is still the template, is refused', () => {
  for (const line of [
    'Review: subagents | Standards, Spec | Impact and Adversary skipped',
    'Review: subagents | Standards, Spec, Impact skipped, Adversary skipped | 0 act on, 0 fixed, 0 kept',
    'Review: subagents | Standards, Spec, Impact, Adversary (no report) | 0 act on, 0 fixed, 0 kept',
    'Review: subagents | Standards, Spec, Impact, Adversary (<lenses>) | <n> act on, <n> fixed, <n> kept',
    FULL.replace('1 kept', '0 kept'),
    'Review: waived by user: <their words>',
    'Review: waived by user: ""',
    'Follow-up: replaced `skip: review: typed`; review pending',
    `${FULL}\n**Review**: NOT RUN: no Agent tool`,
  ]) assert.notEqual(gateOf('Tier: full', line), 'yes', line);
  assert.match(gateOf('Tier: light', 'Review: self | seen: <where a mistake shows>; undone: yes; contained: src/a.ts:4'), /seen, undone/);
  assert.match(gateOf('Tier: check', 'skip: review: tier check'), /no Review: line/);
  assert.match(gateOf('Tier: check', '```\n## Changelog\n```\nReview: not run: x'), /did not run/);
});

test('review gate: a plan that names two tiers is refused, so an old tier cannot hide the new one', () => {
  for (const plan of ['Tier: light -> full (no caller evidence)', 'Tier: light\nTier: full (corrected)', 'Tier: light\n\n## Test plan (corrected)\nTier: full'])
    assert.match(gateOf(plan, SELF), /more than one tier/, plan);
  assert.equal(gateOf('Tier: light (not full: one caller)', SELF), 'yes');
});

test('review gate: Markdown variants, wrapped lines and code fences do not block a good ticket', () => {
  for (const plan of ['**Tier**: full', '- **Tier:** `full`', 'Tier: Full', '```\nTier: full\nSeams: x\n```', '```\n## Changelog\n```\nTier: full'])
    assert.equal(gateOf(plan, FULL), 'yes', plan);
  for (const result of [
    FULL.replace('Review:', '**Review**:'),
    `\`\`\`\n## Changelog\n\`\`\`\n${FULL}`,
    `${FULL}\n\`\`\`\nReview: pending moderation\n\`\`\``,
    FULL.replace('Impact, ', 'Impact,\n  '),
    'Review: Waived by user: "ship it"',
  ]) assert.equal(gateOf('Tier: full', result), 'yes', result);
  assert.equal(gateOf('Tier: light', 'Review: **self** | **seen**: a;\n  undone: b;\n  contained: c'), 'yes');
  assert.equal(reviewProblem(reviewed('full', FULL).replace(/\n/g, '\r\n'), 'empowerment'), undefined);
  assert.equal(reviewProblem('# T-1: x\n\n**Type:** spike\n\n## Result\n', 'empowerment'), undefined);
});

test('mode: read from any bold or code form, and unset in the template', () => {
  for (const line of ['- **Mode**: `empowerment`. x', '- **Mode:** `empowerment`', 'Mode: Empowerment', '**Mode**: **empowerment**']) assert.equal(modeOf(line), 'empowerment', line);
  assert.equal(modeOf('- **Mode**: `<micromanagement | empowerment>`'), undefined);
});

test('review gate: NOT RUN stops the overview from any status, and a shared id is refused', () => {
  const work = repo([{ id: 'T-1', nn: '01', status: 'done', result: 'VERIFIED\nReview: NOT RUN: no tool' }, { id: 'T-2', nn: '02' }]);
  assert.match(overview(work), /Next: stopped: T-1 has no review/);
  const twice = repo([{ id: 'T-1', nn: '01', result: SELF }, { id: 'T-1', nn: '01', epic: 'tracked' }]);
  const run = spawnSync(process.execPath, [STATE, twice, '--can-deliver', 'T-1'], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /2 tickets have this id/);
});
