import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { codeTree, deliveryProblem } from '../skills/session-progress/state.mts';

const repo = () => {
  const root = mkdtempSync(join(tmpdir(), 'gate-'));
  const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.email', 't@example.invalid');
  git('config', 'user.name', 't');
  mkdirSync(join(root, '.work/tickets/e'), { recursive: true });
  const file = join(root, '.work/tickets/e/01-T-1-a.md');
  writeFileSync(file, '# T-1: A\n\n**Status:** in-progress\n**Tier:** full\n**Contained:** no: auth\n**Review:**\n**Reviewed:**\n');
  writeFileSync(join(root, 'app.js'), '1\n');
  git('add', '-A');
  git('commit', '-qm', 'plan');
  const set = (name: string, value: string) => writeFileSync(file, readFileSync(file, 'utf8').replace(new RegExp(`\\*\\*${name}:\\*\\*.*`), `**${name}:** ${value}`));
  const review = () => { set('Review', 'subagents: Standards, Spec, Impact, Adversary'); set('Reviewed', codeTree(root)!); };
  return { root, work: join(root, '.work'), git, set, review };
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

test('gate: code edited after the review is refused until the ticket is delivered', () => {
  const { root, work, git, set, review } = repo();
  writeFileSync(join(root, 'feature.js'), 'a\n');
  review();
  assert.equal(deliveryProblem(work, 'T-1'), undefined);
  appendFileSync(join(root, 'feature.js'), 'fix\n');
  assert.match(deliveryProblem(work, 'T-1')!, /changed after the review.*Fixes after a review/);
  set('Status', 'done');
  assert.match(deliveryProblem(work, 'T-1')!, /changed after the review/, 'done written but not committed is not delivered');
  review();
  git('add', '-A');
  git('commit', '-qm', 'T-1');
  writeFileSync(join(root, 'next.js'), 'b\n');
  assert.equal(deliveryProblem(work, 'T-1'), undefined, 'later work does not reopen a delivered ticket');
});

test('gate: a self review is asked to read the change, not to start a subagent', () => {
  const { root, work, set } = repo();
  set('Tier', 'light');
  set('Contained', 'yes: no caller');
  set('Review', 'self');
  assert.match(deliveryProblem(work, 'T-1')!, /no \*\*Reviewed:\*\* line/);
  set('Reviewed', codeTree(root)!);
  writeFileSync(join(root, 'feature.js'), 'a\n');
  assert.match(deliveryProblem(work, 'T-1')!, /read that change yourself/);
});
