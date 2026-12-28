import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { codeTree, deliveryProblem } from '../skills/session-progress/scripts/state.mts';

const STATE = join(import.meta.dirname, '../skills/session-progress/scripts/state.mts');

const repo = () => {
  const root = mkdtempSync(join(tmpdir(), 'gate-'));
  const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.email', 't@example.invalid');
  git('config', 'user.name', 't');
  mkdirSync(join(root, '.work/tickets/e'), { recursive: true });
  mkdirSync(join(root, '.work/reviews'), { recursive: true });
  mkdirSync(join(root, 'docs/agents'), { recursive: true });
  writeFileSync(join(root, 'docs/agents/workflow.md'), '- **Mode**: `empowerment`\n- **Delivery**: `commit`\n- **Storage**: `in-repo`\n');
  const file = join(root, '.work/tickets/e/01-T-1-a.md');
  writeFileSync(file, '# T-1: A\n\n**Status:** in-progress\n**Base:** abc1234\n**Baseline:** green\n**Tier:** full\n**Contained:** no: auth\n**Review:**\n**Reviewed:**\n\n- [x] It works\n\n' +
    '## Test plan\nSeams: GET /a\nBaseline: `npm test`\n\n| What | Kind | Proof | Expected value comes from |\n|---|---|---|---|\n| a | api | a.test | spec |\n\n' +
    '## Result\nProof: `node check.cjs` -> pass 1\nAble to fail: red without the guard\nVerdict: VERIFIED\nFindings: 0 act on, 0 fixed, 0 kept\nApplied: test-plan\n');
  writeFileSync(join(root, 'app.js'), '1\n');
  writeFileSync(join(root, 'check.cjs'), '');
  git('add', '-A');
  git('commit', '-qm', 'plan');
  const set = (name: string, value: string) => writeFileSync(file, readFileSync(file, 'utf8').replace(new RegExp(`\\*\\*${name}:\\*\\*.*`), `**${name}:** ${value}`));
  const review = () => {
    set('Review', 'subagents: Standards, Spec, Impact, Adversary');
    set('Reviewed', codeTree(root)!);
    writeFileSync(join(root, '.work/reviews/T-1.md'), `# Review T-1\n\n- **Snapshot:** ${codeTree(root)}\n`);
  };
  return { root, file, work: join(root, '.work'), git, set, review };
};

test('snapshot: sees new files, ignores .work, leaves the index alone', () => {
  const { root, git } = repo();
  const before = codeTree(root);
  appendFileSync(join(root, '.work/tickets/e/01-T-1-a.md'), 'note\n');
  assert.equal(codeTree(root), before);
  writeFileSync(join(root, 'new.js'), '2\n');
  assert.notEqual(codeTree(root), before);
  assert.match(git('diff', before!, codeTree(root)!), /new\.js/);
  assert.equal(git('diff', '--cached', '--name-only'), '');
});

test('gate: code edited after the review is refused, and a committed ticket can still be closed', () => {
  const { root, work, git, set, review } = repo();
  writeFileSync(join(root, 'feature.js'), 'a\n');
  review();
  assert.equal(deliveryProblem(work, 'T-1'), undefined);
  appendFileSync(join(root, 'feature.js'), 'fix\n');
  assert.match(deliveryProblem(work, 'T-1')!, /changed after the review.*fix-recheck/);
  set('Status', 'done');
  assert.match(deliveryProblem(work, 'T-1')!, /changed after the review/, 'the status does not switch the check off');
  review();
  git('add', '-A');
  git('commit', '-qm', 'T-1');
  assert.equal(deliveryProblem(work, 'T-1'), undefined, 'the commit itself changes nothing');
  writeFileSync(join(root, 'next.js'), 'b\n');
  assert.equal(deliveryProblem(work, 'T-1', { closing: true }), undefined);
  set('Review', '');
  assert.match(deliveryProblem(work, 'T-1', { closing: true })!, /Review.*empty/, 'closing still needs the review');
  const cli = spawnSync(process.execPath, [STATE, work, '--can-close', 'T-1'], { encoding: 'utf8' });
  assert.match(cli.stderr, /^can-close: T-1: NO:/);
});

test('snapshot: sees an ignored file that was force-added', () => {
  const { root, git } = repo();
  writeFileSync(join(root, '.gitignore'), '*.local\n');
  writeFileSync(join(root, 'a.local'), '1\n');
  git('add', '-f', 'a.local');
  const before = codeTree(root);
  writeFileSync(join(root, 'a.local'), '2\n');
  assert.notEqual(codeTree(root), before);
});

test('gate: a self review is asked to read the change, not to start a subagent', () => {
  const { root, work, file, set } = repo();
  set('Tier', 'light');
  set('Contained', 'yes: no caller');
  writeFileSync(file, readFileSync(file, 'utf8').replace('Findings:', 'Tier recheck: light holds: app.js\nFindings:'));
  set('Review', 'self');
  assert.match(deliveryProblem(work, 'T-1')!, /no \*\*Reviewed:\*\* line/);
  set('Reviewed', codeTree(root)!);
  writeFileSync(join(root, 'feature.js'), 'a\n');
  assert.match(deliveryProblem(work, 'T-1')!, /read that change yourself/);
});

test('gate: a snapshot git cannot take refuses delivery', () => {
  const { root, work, git, review } = repo();
  review();
  git('init', '-q', 'vendor');
  writeFileSync(join(root, 'app.js'), 'changed\n');
  assert.match(deliveryProblem(work, 'T-1')!, /cannot snapshot/);
});

test('gate: --branch refuses when the reviewed checkout is not on the delivered branch', () => {
  const { root, work, git, review } = repo();
  const run = (...args: string[]) => spawnSync(process.execPath, [STATE, work, ...args], { encoding: 'utf8' });
  git('branch', 'integ');
  review();
  assert.equal(run('--can-deliver', 'T-1').status, 0);
  assert.match(run('--can-deliver', 'T-1', '--branch', 'integ').stderr, /NO: .* is on .*, not on integ/);
  assert.equal(run('--snapshot', '--branch', 'integ').status, 1);
  assert.equal(run('--can-deliver', 'T-1', '--branch').status, 1);
  git('switch', '-q', 'integ');
  assert.equal(run('--can-deliver', 'T-1', '--branch', 'integ').status, 0);
  assert.equal(run('--snapshot', '--branch', 'integ').stdout.trim(), codeTree(root));
});

test('gate: the proof is rerun, and a red one refuses delivery whatever the ticket claims', () => {
  const { root, work, file, git, review } = repo();
  const prove = (code: string): string | undefined => {
    writeFileSync(join(root, 'check.cjs'), code);
    review();
    return deliveryProblem(work, 'T-1');
  };
  const line = (proof: string): void => writeFileSync(file, readFileSync(file, 'utf8').replace(/^Proof: .*$/m, () => `Proof: ${proof}`));
  assert.equal(prove(''), undefined);
  assert.match(prove('console.log("2 tests red"); process.exit(3);')!, /rerun now, failed \(exit 3\): node check\.cjs\n {2}2 tests red\n/);
  assert.equal(deliveryProblem(work, 'T-1', { closing: true }), undefined, 'closing old work reruns nothing');
  line('`node check.cjs | cat` -> pass');
  assert.match(deliveryProblem(work, 'T-1')!, /exit 3/, 'a pipe does not hide the failure');
  line('by hand: opened the page');
  assert.equal(deliveryProblem(work, 'T-1'), undefined);
  line('`node check.cjs` -> pass');
  assert.match(prove('require("fs").writeFileSync("made.js", "1");')!, /changed after the review/, 'what the proof writes is unread code');
  assert.match(git('status', '--short'), /made\.js/);
});
