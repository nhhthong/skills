import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkTickets } from '../skills/plan-tickets/scripts/check-tickets.mts';
import { flowGaps, proofOf, specGaps, stepOf, type Step } from '../skills/session-progress/scripts/flow.mts';
import { readNotes, readRequirements } from '../skills/session-progress/scripts/state.mts';

const STATE = join(import.meta.dirname, '../skills/session-progress/scripts/state.mts');
const TEMPLATE = readFileSync(join(import.meta.dirname, '../skills/plan-tickets/references/ticket-template.md'), 'utf8').match(/```markdown\n([\s\S]*?)```/)![1];

const FULL = `# T-1: Buy a product

**Type:** feature
**Requirements:** R1.1
**Status:** in-progress
**Files:** a.ts
**Proof:** npm test
**Step:** deliver
**Base:** abc1234
**Baseline:** none: no code at Base
**Tier:** full
**Contained:** no: severe, stock
**Review:** subagents: Standards, Spec, Impact, Adversary

**What to build:** a visitor buys a product.

- [x] Stock goes down
- [x] Too little stock is refused

## Test plan

Seams: \`POST /api/purchases\`
Baseline: \`npm test\`

| What | Kind | Proof | Expected value comes from |
|---|---|---|---|
| buying | api | buy.test | literals |

## Result
Goal: buy.
Proof: \`node -e 0\` -> pass 7
Able to fail (each on a broken copy): no stock condition
**Verdict:** VERIFIED
Findings: 2 act on, 1 fixed, 1 kept. Lenses: Timing.
- Kept: slow start: outside this ticket
Applied: test-plan

## Standards
A report under its own heading.
`;
const NOTES = 'D-1 | 2026-01-01 | decision | epic:shop | Store: small. Rejected: files. By: explore-decide\nD-2 | 2026-01-01 | decision | T-9 | Other: x. Rejected: y.\n';
const gaps = (text: string, upTo: Step = 'close', notes = NOTES): string[] =>
  flowGaps({ text, id: 'T-1', epic: 'shop', notes: readNotes(notes), upTo }).map((g) => `[${g.step}] ${g.problem}`);
const only = (text: string, want: RegExp, notes?: string): void => {
  const got = gaps(text, 'close', notes);
  assert.equal(got.length, 1, got.join('\n') || 'no gap reported');
  assert.match(got[0], want);
};

test('flow: a complete ticket has no gap', () => {
  assert.deepEqual(gaps(FULL), []);
  assert.deepEqual(gaps(FULL.replace(/\n/g, '\r\n')), []);
});

test('flow: each record left out is named with its step', () => {
  only(FULL.replace('- [x] Too', '- [ ] Too'), /^\[build\] acceptance criteria not ticked \(1\): "Too little stock is refused"/);
  only(FULL.replace('**Verdict:** VERIFIED', '**Verdict:** NOT VERIFIED'), /^\[deliver\] the verdict is "NOT VERIFIED"/);
  only(FULL.replace('**Verdict:** VERIFIED\n', ''), /no `Verdict: VERIFIED`/);
  only(FULL.replace('2 act on, 1 fixed', '4 act on, 0 fixed'), /^\[review\] Findings: 4 act on, but 0 fixed and 1 kept/);
  only(FULL.replace('- Kept: slow start: outside this ticket\n', ''), /1 kept, but 0/);
  only(FULL.replace(/^Findings.*\n/m, ''), /no `Findings:/);
  only(FULL.replace('**Base:** abc1234', '**Base:**'), /^\[build\] \*\*Base:\*\*/);
  only(FULL.replace('**Baseline:** none: no code at Base', '**Baseline:**'), /\*\*Baseline:\*\* is empty/);
  only(FULL.replace('| buying | api | buy.test | literals |\n', ''), /^\[plan proof\] .*no table row/);
  only(FULL.replace('Able to fail (each on a broken copy): no stock condition\n', ''), /Able to fail/);
  only(FULL.replace('Proof: `node -e 0` -> pass 7', 'Proof:'), /no `Proof:/);
  only(FULL.replace('Proof: `node -e 0` -> pass 7', 'Proof: all tests pass'), /^\[build\] .*cannot be rerun/);
  only(FULL.replace('**Tier:** full\n', ''), /^\[plan proof\] no \*\*Tier/);
  assert.equal(gaps(FULL.replace(/## Result[\s\S]*/, '## Result\n')).length, 5);
});

test('flow: a label alone on its line is read from the next one', () => {
  assert.deepEqual(gaps(FULL.replace('Proof: `node -e 0` -> pass 7', 'Proof:\n\n- `node -e 0` -> pass 7')), []);
});

test('flow: the proof to rerun is the one of the Result, a command in backticks or a proof by hand', () => {
  const proof = (line: string) => proofOf(`## Result\n${line}\n\n## Standards\nProof: \`rm -rf x\`\n`);
  assert.deepEqual(proof('Proof: `npm test` -> `58 passed`; `b.cjs` -> ok'), { command: 'npm test' });
  assert.deepEqual(proof('- **Proof:** ``echo `date` `` -> today'), { command: 'echo `date`' });
  assert.deepEqual(proof('Proof: by hand: opened the page, the title reads Orders'), { byHand: 'opened the page, the title reads Orders' });
  for (const line of ['Proof: by hand:', 'Proof: npm test -> ok', 'Proof: the suite, `npm test`', '']) assert.equal(proof(line), undefined, line);
});

test('flow: only the steps before the current one are asked for', () => {
  const planned = FULL.replace(/- \[x\]/g, '- [ ]').replace(/## Result[\s\S]*/, '## Result\n');
  assert.deepEqual(gaps(planned, 'build'), []);
  assert.equal(gaps(planned, 'review').length, 3);
  assert.equal(stepOf('**Step:** fill gaps'), 'fill gaps');
  assert.equal(stepOf('**Step:** `Build` (slice 2)'), 'build');
  assert.equal(stepOf('**Step:** coding'), undefined);
});

test('flow: tier check and a spike need less', () => {
  const check = FULL.replace('**Tier:** full', '**Tier:** check').replace('no: severe, stock', 'yes: rg finds no caller').replace(/\*\*Review:.*/, '**Review:** none')
    .replace(/^\*\*Baseline.*\n/m, '').replace(/## Test plan[\s\S]*/, '## Test plan\n\nProof: `npm run build` exits 0\n\n## Result\nProof: `npm run build` -> exit 0\nTier recheck: check holds: one label in a.ts\nVerdict: VERIFIED\nApplied: test-plan\n');
  assert.deepEqual(gaps(check), []);
  only(check.replace('Proof: `npm run build` exits 0\n', ''), /^\[plan proof\] .*No test/);
  only(check.replace(/^Tier recheck.*\n/m, ''), /^\[review\] .*`Tier recheck: check holds:/);
  only(check.replace('check holds: one label in a.ts', 'check holds: <what the diff touches>'), /Tier recheck/);
  only(check.replace('check holds: one', 'light holds: one'), /Tier recheck/);
  assert.deepEqual(gaps('# T-1: x\n\n**Type:** spike\n'), []);
});

test('flow: a decision says who made it; the last line and a replacement count', () => {
  const bare = 'D-1 | 2026-01-01 | decision | R1.1, T-1 | Store: small. Rejected: files.\n';
  only(FULL, /^\[fill gaps\] D-1 in .*explore-decide/, bare);
  only(FULL, /D-1 in/, bare.replace('files.', 'files. By: agent'));
  only(FULL, /D-1, D-3 in/, `${bare}D-3 | 2026-01-01 | decision | epic:shop | b: c. Rejected: d.\n`);
  assert.deepEqual(gaps(FULL, 'close', `${bare}D-1 | 2026-01-02 | decision | T-1 | Store: small. Rejected: files. By: user\n`), []);
  assert.deepEqual(gaps(FULL, 'close', `${bare}D-3 | 2026-01-02 | decision | T-1 | supersedes D-1: b. Rejected: c. By: agent, easy to undo\n`), []);
});

test('template: text nobody replaced is found in the ticket and by the linter, in a closed ticket by neither', () => {
  const left = gaps(TEMPLATE, 'orient').join('\n');
  assert.match(left, /What to build/);
  assert.match(left, /acceptance criterion is still/);
  assert.match(left, /\*\*Proof:\*\* still holds/);
  const dir = mkdtempSync(join(tmpdir(), 'flow-'));
  const sentence = TEMPLATE.match(/^\*\*What to build:.*$/m)![0];
  const put = (status: string): void => writeFileSync(join(dir, '01-T-1-a.md'), FULL.replace(/^\*\*What to build.*$/m, sentence).replace('in-progress', status));
  put('ready');
  assert.match(checkTickets(dir).join('\n'), /What to build:\*\* still holds/);
  put('done');
  assert.doesNotMatch(checkTickets(dir).join('\n'), /still holds/);
});

test('spec: codes, statuses, open points, epics and decisions', () => {
  const spec = (index: string): string[] => specGaps({ index, rows: readRequirements(index), notes: readNotes(NOTES) });
  const good = `## Requirements
| ID | Where | Status |
|---|---|---|
| R1.1 | a | ✅ |
| R1.2 | b | ✅ |
| R1.3 | c | ⚠️ O-1 |

## Epics
- shop: R1.1-R1.3. not cut.

## Open points
- ⚠️ O-1: which limit. Owed by product since today.

## Decisions
- D-1: small store
`;
  assert.deepEqual(spec(good), []);
  assert.deepEqual(spec('## Epics\n- shop: R1.1. not cut.\n'), []);
  const one = (from: string, to: string, want: RegExp): void => {
    const got = spec(good.replace(from, to));
    assert.equal(got.length, 1, got.join('\n'));
    assert.match(got[0], want);
  };
  one('| b | ✅ |', '| b | |', /R1\.2 has no status/);
  one('R1.1-R1.3', 'R1.1, R1.3', /R1\.2 belongs to no epic/);
  one('⚠️ O-1 |', '⚠️ |', /names no open point/);
  one('⚠️ O-1 |', '⚠️ O-7 |', /waits on O-7/);
  one('Owed by product since today.', '', /O-1 does not say who owes/);
  one('- D-1:', '- D-8:', /D-8 is listed/);
  one('| R1.2 | b |', '| R1.1 | b |', /R1\.1 is listed twice/);
  assert.match(spec('# x\n').join(), /no requirement has a code/);
});

test('command: --check exits 1 with the list, 0 when complete, and the delivery gate asks for every step', () => {
  const work = join(mkdtempSync(join(tmpdir(), 'flow-')), '.work');
  mkdirSync(join(work, 'tickets/shop'), { recursive: true });
  mkdirSync(join(work, 'reviews'), { recursive: true });
  writeFileSync(join(work, 'reviews/T-1.md'), '# Review T-1\n');
  const file = join(work, 'tickets/shop/01-T-1-buy.md');
  writeFileSync(join(work, 'notes.md'), NOTES);
  const run = (...args: string[]) => spawnSync(process.execPath, [STATE, work, ...args], { encoding: 'utf8' });
  writeFileSync(file, FULL);
  assert.equal(run('--check', 'T-1').stdout, 'check: T-1: complete\n');
  assert.equal(run('--can-deliver', 'T-1').status, 0);
  writeFileSync(file, FULL.replace('**Verdict:** VERIFIED', 'Verdict: INCONCLUSIVE'));
  assert.equal(run('--check', 'T-1').status, 0, 'the verdict belongs to the step it is about to do');
  const refused = run('--can-deliver', 'T-1');
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /NO: 1 missing:\n  - \[deliver\] the verdict is "INCONCLUSIVE"/);
  assert.equal(run('--can-close', 'T-1').status, 0, 'closing old work asks only for its review');
  writeFileSync(file, FULL.replace('- [x] Too', '- [ ] Too').replace('**Review:** subagents: Standards, Spec, Impact, Adversary', '**Review:** self'));
  const missing = run('--check', 't-1');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /NOT COMPLETE, 2 missing[^]*\[build\][^]*\[review\] "self" is not a review for tier full/);
  assert.match(run().stdout, /1\/2 criteria open · missing in finished steps: 1 \(--check T-1\)/);
  writeFileSync(file, FULL.replace('**Step:** deliver', '**Step:**'));
  assert.match(run('--check', 'T-1').stderr, /\*\*Step:\*\* is ""/);
  assert.equal(run('--check', 'T-9').status, 1);
  assert.equal(run('--check').status, 1);
  assert.match(run('--check', 'spec').stderr, /no requirement has a code/);
});
