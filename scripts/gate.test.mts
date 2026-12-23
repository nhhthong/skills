import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { codeTree, commitProblem, deliveryProblem } from '../skills/session-progress/state.mts';

const HOOK = join(import.meta.dirname, '../skills/session-progress/commit-hook.mts');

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

test('gate: code edited after the review is refused, the reviewed code passes before and after its commit', () => {
  const { root, work, git, set, review } = repo();
  writeFileSync(join(root, 'feature.js'), 'a\n');
  review();
  assert.equal(deliveryProblem(work, 'T-1'), undefined);
  appendFileSync(join(root, 'feature.js'), 'fix\n');
  assert.match(deliveryProblem(work, 'T-1')!, /changed after the review/);
  review();
  set('Status', 'done');
  git('add', '-A');
  git('commit', '-qm', 'T-1');
  assert.equal(deliveryProblem(work, 'T-1'), undefined);
  writeFileSync(join(root, 'next.js'), 'b\n');
  assert.match(deliveryProblem(work, 'T-1')!, /changed after the review/);
  assert.equal(commitProblem(work), undefined, 'a delivered ticket does not block later commits');
});

test('commit hook: blocks an unreviewed commit of ticket work and nothing else', () => {
  const { root, review } = repo();
  const hook = (command: string) => spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ cwd: root, tool_input: { command } }), encoding: 'utf8' });
  assert.equal(hook('git commit -m plan').status, 0, 'only .work may change');
  writeFileSync(join(root, 'feature.js'), 'a\n');
  const refused = hook('git add -A && git -c user.name=x commit -m wip');
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /T-1/);
  assert.equal(hook('git log --grep commit').status, 0);
  review();
  assert.equal(hook('git commit -m T-1').status, 0);
});
