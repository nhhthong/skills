// Regression tests for the merge blockers found in the review of v3.0.0. All but the
// guard "goes ahead once the reviewed ticket is delivered" failed before the fix.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkTickets, section } from '../skills/plan-tickets/scripts/check-tickets.mts';
import { flowGaps, specGaps } from '../skills/session-progress/scripts/flow.mts';
import { reviewProblem } from '../skills/session-progress/scripts/review-line.mts';
import { brief, codeTree, deliveryProblem, overview, readRequirements, reviewPlan } from '../skills/session-progress/scripts/state.mts';
import { migrateV3 } from '../skills/setup-repo/scripts/migrate-v3.mts';

const SKILLS = join(import.meta.dirname, '../skills');
const STATE = join(SKILLS, 'session-progress/scripts/state.mts');
const AUDIT = join(SKILLS, 'implement-epic/scripts/worktree-audit.sh');
const MIGRATE = join(SKILLS, 'setup-repo/scripts/migrate-v3.mts');

type Fixture = { root: string; work: string; git: (...a: string[]) => string; put: (path: string, text: string) => void };
const repo = (project = '.'): Fixture => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'blk-')));
  const git = (...a: string[]): string => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const put = (path: string, text: string): void => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'b@example.invalid');
  git('config', 'user.name', 'b');
  const home = join(root, project);
  put(join(project, 'docs/agents/workflow.md'), '- **Mode**: `empowerment`\n- **Delivery**: `pr`\n- **Storage**: `in-repo`\n');
  put('app.js', '1\n');
  git('add', '-A');
  git('commit', '-qm', 'init');
  return { root, work: join(home, '.work'), git, put };
};

const ticket = (o: { id?: string; status?: string; tier?: string; review?: string; reviewed?: string; base?: string; blocked?: string; req?: string; result?: string } = {}): string => `# ${o.id ?? 'T-1'}: A

**Type:** feature
**Parent:** e
**Requirements:** ${o.req ?? 'none'}
**Blocked by:** ${o.blocked ?? 'None'}
**Status:** ${o.status ?? 'in-progress'}
**New infrastructure:** none
**Files:** app.js
**Proof:** node -e 0
**Base:** ${o.base ?? 'abc1234'}
**Baseline:** green
**Tier:** ${o.tier ?? 'full'}
**Contained:** ${o.tier && o.tier !== 'full' ? 'yes: no caller' : 'no: shared route'}
**Review:** ${o.review ?? 'subagents: Standards, Spec, Impact, Adversary'}
**Reviewed:** ${o.reviewed ?? ''}

- [x] It works

## Test plan

Seams: GET /a
Baseline: \`npm test\`

| What | Kind | Proof | Source |
|---|---|---|---|
| a | api | a.test | spec |

## Result

${o.result ?? 'Proof: `node -e 0` -> ok\nAble to fail: seen red\nVerdict: VERIFIED\nFindings: 0 act on, 0 fixed, 0 kept\nApplied: test-plan'}
`;

const reviewedTicket = (f: Fixture, o: Parameters<typeof ticket>[0] = {}): string => {
  const id = codeTree(f.root, f.work)!;
  mkdirSync(join(f.work, 'tickets/e'), { recursive: true });
  mkdirSync(join(f.work, 'reviews'), { recursive: true });
  writeFileSync(join(f.work, 'tickets/e/01-T-1-a.md'), ticket({ reviewed: id, ...o }));
  writeFileSync(join(f.work, 'reviews/T-1.md'), `# Review T-1\n\n- **Snapshot:** ${id}\n`);
  return id;
};
const cli = (...args: string[]) => spawnSync(process.execPath, args, { encoding: 'utf8' });

test('snapshot: a repo whose file list passes 1 MiB', () => {
  const f = repo();
  const deep = `packages/${'a-rather-long-package-name/'.repeat(8)}`;
  mkdirSync(join(f.root, deep), { recursive: true });
  for (let i = 0; i < 4500; i++) writeFileSync(join(f.root, deep, `module-${i}.ts`), '');
  f.git('add', '-A');
  assert.ok(execFileSync('git', ['ls-files', '-s'], { cwd: f.root, maxBuffer: 1 << 28 }).length > 1 << 20);
  assert.match(codeTree(f.root)!, /^[0-9a-f]{40}$/);
});

test('snapshot: a sparse checkout is accepted, a skip-worktree file on disk is not', () => {
  const f = repo();
  f.put('big/a.js', '1\n');
  f.git('add', '-A');
  f.git('commit', '-qm', 'big');
  const full = codeTree(f.root);
  f.git('update-index', '--skip-worktree', 'big/a.js');
  rmSync(join(f.root, 'big'), { recursive: true });
  assert.equal(codeTree(f.root), full, 'a file left out counts as it is committed');
  f.put('big/a.js', 'evil()\n');
  assert.throws(() => codeTree(f.root), /big\/a\.js/);
});

test('snapshot: --snapshot <ID> alone pins the ref, and an unknown word is not taken for an id', () => {
  const f = repo();
  reviewedTicket(f);
  const run = (...a: string[]) => spawnSync(process.execPath, [STATE, ...a], { cwd: f.root, encoding: 'utf8' });
  const out = run('--snapshot', 'T-1');
  assert.equal(out.status, 0, out.stderr);
  assert.equal(f.git('rev-parse', 'refs/work/snapshots/T-1'), out.stdout.trim());
});

test('sections: a note in parentheses after the heading is accepted, another heading is not', () => {
  assert.equal(section('## Test plan (added by /dev:implement-ticket)\nSeams: a\n', 'Test plan').trim(), 'Seams: a');
  assert.equal(section('## Test plan format\nSeams: a\n', 'Test plan').trim(), '');
});

test('review plan: a work dir inside one package still diffs the whole monorepo', () => {
  const f = repo('packages/a');
  const base = f.git('rev-parse', '--short', 'HEAD');
  reviewedTicket(f, { base });
  f.put('packages/b/index.js', 'b\n');
  f.put('packages/b/yarn.lock', 'x\n');
  const plan = reviewPlan(f.work, 'T-1');
  assert.ok(plan.ok, plan.ok ? '' : plan.error);
  const cmd = plan.text.match(/DiffCmd: (.*)/)![1];
  const diff = execFileSync('bash', ['-c', cmd], { cwd: join(f.root, 'packages/a'), encoding: 'utf8' });
  assert.match(diff, /packages\/b\/index\.js/);
  assert.doesNotMatch(diff, /\.work\/|yarn\.lock/);
  assert.match(plan.text, /LockfilesChanged: 1 file/);
});

test('review plan: a Base that is no commit is refused instead of giving an empty diff', () => {
  const f = repo();
  reviewedTicket(f, { base: 'abcdef1' });
  const plan = reviewPlan(f.work, 'T-1');
  assert.equal(plan.ok, false);
  if (!plan.ok) assert.match(plan.error, /not a commit/);
});

test('verdict: only VERIFIED alone is delivered, and a pasted report does not replace it', () => {
  const t = (result: string): string[] => flowGaps({ id: 'T-1', epic: 'e', notes: [], upTo: 'close', text: ticket({ result: `Proof: \`node -e 0\` -> ok\nAble to fail: red\nFindings: 0 act on, 0 fixed, 0 kept\nApplied: test-plan\n${result}` }) }).filter((g) => g.step === 'deliver').map((g) => g.problem);
  assert.deepEqual(t('Verdict: VERIFIED'), []);
  for (const v of ['VERIFIED only partly', 'VERIFIED | NOT VERIFIED | INCONCLUSIVE', 'VERIFIED (pending QA)']) assert.match(t(`Verdict: ${v}`).join(), /only VERIFIED/, v);
  assert.match(t('Verdict: NOT VERIFIED\n\n### Worker report\nVerdict: VERIFIED').join(), /only VERIFIED/);
  assert.match(t('Verdict: NOT VERIFIED\n\n```\nVerdict: VERIFIED\n```').join(), /only VERIFIED/);
  assert.deepEqual(t('Verdict: VERIFIED\n\n### Worker report\nVerdict: NOT VERIFIED'), []);
});

test('gate: a review file that is empty or of another snapshot is refused; closing old work does not ask for one', () => {
  const f = repo();
  reviewedTicket(f);
  assert.equal(deliveryProblem(f.work, 'T-1'), undefined);
  writeFileSync(join(f.work, 'reviews/T-1.md'), '');
  assert.match(deliveryProblem(f.work, 'T-1')!, /does not name the reviewed snapshot/);
  rmSync(join(f.work, 'reviews/T-1.md'));
  assert.match(deliveryProblem(f.work, 'T-1')!, /artifact missing/);
  assert.equal(deliveryProblem(f.work, 'T-1', { closing: true }), undefined);
});

test('review line: a user who reviewed a typed ticket can close it, and only with their words', () => {
  const p = (review: string, closing: boolean, mode: 'micromanagement' | 'empowerment' = 'micromanagement', tier = 'full'): string | undefined => reviewProblem({ text: ticket({ review, tier }), mode, closing });
  assert.equal(p('typed', false), undefined);
  assert.match(p('typed', true)!, /by user:/);
  assert.equal(p('by user: "reviewed, merge it"', true), undefined);
  assert.equal(p('by user: "reviewed"', false, 'empowerment'), undefined);
  assert.ok(p('by user:', true));
  assert.ok(p('by user: <their words>', true));
  assert.equal(p('self', true, 'micromanagement', 'light'), undefined, 'a later Mode does not judge a delivered ticket again');
  assert.ok(p('self', false, 'micromanagement', 'light'));
});

test('gate: delivery prints the sensitive-path warning and still says yes', () => {
  const f = repo();
  const base = f.git('rev-parse', '--short', 'HEAD');
  f.put('src/authService.ts', 'x\n');
  reviewedTicket(f, { base, tier: 'light', review: 'self', result: 'Proof: `node -e 0` -> ok\nAble to fail: red\nVerdict: VERIFIED\nTier recheck: light holds: src/authService.ts\nFindings: 0 act on, 0 fixed, 0 kept\nApplied: test-plan' });
  const out = cli(STATE, f.work, '--can-deliver', 'T-1');
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /yes\nWarning: .*authService\.ts/);
});

const SPEC = '## Requirements\n| ID | Where | Status |\n|---|---|---|\n| R1.1 | a | ✅ (already built, src/a.ts) |\n| R1.2 | b | ✅ (descoped, D-3) |\n| R1.3 | c | ✅ |\n';
test('requirements already built or descoped need no ticket', () => {
  const f = repo();
  mkdirSync(join(f.work, 'tickets'), { recursive: true });
  writeFileSync(join(f.work, 'spec-index.md'), SPEC);
  assert.match(overview(f.work), /Decided, no ticket yet: R1\.3\n/);
  const gaps = JSON.stringify(specGaps({ index: SPEC + '\n## Epics\n| Epic | Requirements | Status |\n|---|---|---|\n| e | R1.3 | cut |\n', rows: readRequirements(SPEC), notes: [] }));
  assert.doesNotMatch(gaps, /R1\.1|R1\.2/);
});

test('blockers: GH-12 without a file lives on the tracker; a file with that id still blocks', () => {
  const f = repo();
  f.put('.work/tickets/e/01-T-1-a.md', ticket({ status: 'ready', blocked: 'GH-12' }));
  const lint = (): string => checkTickets(join(f.work, 'tickets')).join('\n');
  assert.doesNotMatch(lint(), /GH-12/);
  assert.match(overview(f.work), /Next: implement-ticket T-1 \(first check on the tracker that GH-12 is closed\)/);
  assert.match(brief(f.work, 'T-1')!, /GH-12 \(on the tracker/);
  f.put('.work/tickets/e/02-T-2-b.md', ticket({ id: 'T-2', status: 'ready', blocked: 'T-99' }));
  assert.match(lint(), /T-99/);
  f.put('.work/tickets/tracked/GH-12-x.md', ticket({ id: 'GH-12', status: 'in-progress' }));
  assert.doesNotMatch(overview(f.work), /Ready: .*T-1/);
});

test('in-repo with a PR per ticket: a ticket delivered on another branch is not offered again', () => {
  const f = repo();
  f.put('.work/tickets/e/01-T-1-a.md', ticket({ status: 'ready' }));
  f.git('add', '-A');
  f.git('commit', '-qm', 'plan');
  f.git('switch', '-qc', 'feat/T-1');
  f.put('.work/tickets/e/01-T-1-a.md', ticket({ status: 'in-review' }));
  f.git('commit', '-qam', 'T-1');
  f.git('switch', '-q', 'main');
  assert.match(overview(f.work), /T-1.*in-review on feat\/T-1/);
  assert.doesNotMatch(overview(f.work), /implement-ticket T-1/);
  assert.match(brief(f.work, 'T-1')!, /STOP: T-1 is already in-review on feat\/T-1/);
  f.put('.work/tickets/e/01-T-1-a.md', ticket({ status: 'dropped' }));
  assert.doesNotMatch(overview(f.work), /On another branch/, 'a cancelled ticket stays cancelled');
  f.git('checkout', '-q', '--', '.');
  f.git('merge', '-q', '--no-ff', '-m', 'm', 'feat/T-1');
  assert.doesNotMatch(overview(f.work), /On another branch/);
});

test('a ticket still in progress here but delivered on another branch is not resumed', () => {
  const f = repo();
  f.put('.work/tickets/e/01-T-1-a.md', ticket({ status: 'in-progress' }));
  f.git('add', '-A');
  f.git('commit', '-qm', 'plan');
  f.git('switch', '-qc', 'feat/T-1');
  f.put('.work/tickets/e/01-T-1-a.md', ticket({ status: 'in-review' }));
  f.git('commit', '-qam', 'T-1');
  f.git('switch', '-q', 'main');
  assert.match(overview(f.work), /T-1.*in-review on feat\/T-1/);
  assert.doesNotMatch(overview(f.work), /In progress:|implement-ticket T-1/);
});

test('an unfinished epic run is the next move, until it writes Finished', () => {
  const f = repo();
  f.put('.work/tickets/e/01-T-1-a.md', ticket({ status: 'in-review' }));
  f.put('.work/plans/epic-run.md', '# Epic run\n\n- Merged in epic: T-1 (feature/T-1_a)\n');
  assert.match(overview(f.work), /Next: implement-epic \(an epic run is unfinished/);
  assert.doesNotMatch(overview(f.work), /no recorded subagent review/);
  f.put('.work/plans/epic-run.md', '# Epic run\n\n- Merged in epic: T-1 (feature/T-1_a)\n- Finished: 2026-12-28\n');
  assert.match(overview(f.work), /Next: implement-ticket T-1/);
  f.put('.work/plans/epic-run.md', '# Epic run\n\n- Merged in epic: T-1 (feature/T-1_a)\n');
  f.put('.work/tickets/e/01-T-1-a.md', ticket({ status: 'done' }));
  assert.doesNotMatch(overview(f.work), /Next: implement-epic/, 'a run whose tickets are all closed is over');
});

test('config values written without backticks are read', () => {
  const f = repo();
  f.put('docs/agents/workflow.md', '- **Mode**: empowerment\n- **Delivery**: pr\n- **Storage:** in-repo\n');
  assert.match(overview(f.work), /Delivery pr · Storage in-repo/);
});

test('work dir reached through a symlink is still left out of the snapshot', () => {
  const f = repo();
  reviewedTicket(f);
  const link = join(mkdtempSync(join(tmpdir(), 'blk-l-')), 'repo');
  symlinkSync(f.root, link);
  assert.equal(codeTree(link, join(link, '.work')), codeTree(f.root, f.work));
});

const legacy = (): Fixture & { id: string } => {
  const f = repo();
  f.put('docs/agents/workflow.md', '- **Storage**: `in-repo`\n- **Git writes**: `run`\n- Next: /dev:implement-spec, then dev:review-code\n- E2E: npm run dev:e2e and `dev:watch`\n');
  f.git('commit', '-qam', 'v2');
  const id = reviewedTicket(f);
  return { ...f, id };
};

test('migrate: refuses while a reviewed ticket is undelivered, and writes nothing', () => {
  const f = legacy();
  const before = readFileSync(join(f.root, 'docs/agents/workflow.md'), 'utf8');
  const refused = cli(MIGRATE, f.root, '--apply');
  assert.equal(refused.status, 1);
  assert.match(refused.stdout, /REFUSED, nothing written/);
  assert.match(refused.stdout, /T-1: reviewed and not delivered/);
  assert.equal(readFileSync(join(f.root, 'docs/agents/workflow.md'), 'utf8'), before);
  assert.equal(deliveryProblem(f.work, 'T-1'), undefined);
  assert.equal(f.git('for-each-ref', 'refs/work'), '');

  const forced = migrateV3(f.root, { apply: true, acceptStaleReviews: true });
  assert.equal(forced.applied, true);
  assert.deepEqual(forced.staleReviews, ['T-1']);
  assert.match(deliveryProblem(f.work, 'T-1')!, /changed after the review/);
});

test('migrate: goes ahead once the reviewed ticket is delivered', () => {
  const f = legacy();
  const file = join(f.work, 'tickets/e/01-T-1-a.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace('**Status:** in-progress', '**Status:** done'));
  assert.equal(migrateV3(f.root, { apply: true }).applied, true);
});

test('migrate: never writes a Mode, and strips dev: only before a skill name', () => {
  const f = legacy();
  const r = migrateV3(f.root, { apply: true, acceptStaleReviews: true });
  const text = readFileSync(join(f.root, 'docs/agents/workflow.md'), 'utf8');
  assert.doesNotMatch(text, /Mode/);
  assert.match(text, /\*\*Git writes\*\*: `run`/);
  assert.match(text, /Next: implement-epic, then review-code/);
  assert.match(text, /npm run dev:e2e and `dev:watch`/);
  assert.ok(r.warnings.some((w) => /No Mode line/.test(w)));
});

test('worktree audit: safe only when removal loses nothing, and a broken worktree does not stop it', () => {
  const f = repo();
  const wt = (name: string): string => join(f.root, '..', `${f.root.split('/').pop()}-${name}`);
  const add = (name: string): string => { f.git('worktree', 'add', '-q', '-b', name, wt(name)); return wt(name); };
  add('clean');
  writeFileSync(join(add('newfile'), 'notes.txt'), 'x\n');
  appendFileSync(join(add('edited'), 'app.js'), '2\n');
  const ahead = add('ahead');
  writeFileSync(join(ahead, 'b.js'), 'b\n');
  execFileSync('git', ['add', '-A'], { cwd: ahead });
  execFileSync('git', ['commit', '-qm', 'b'], { cwd: ahead });
  rmSync(join(add('broken'), '.git'));
  const out = spawnSync('bash', [AUDIT, 'main'], { cwd: f.root, encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
  const bucket = (name: string): string | undefined => out.stdout.split('\n').find((l) => l.endsWith(`-${name}`))?.split('\t')[0];
  assert.deepEqual(['clean', 'newfile', 'edited', 'ahead', 'broken'].map(bucket), ['safe', 'hold-wip', 'hold-wip', 'review', 'review']);
  assert.equal(spawnSync('bash', [AUDIT, 'nope'], { cwd: f.root, encoding: 'utf8' }).status, 1);
});

test('rebase carryover: the documented patch-id sees an indentation change', () => {
  const doc = readFileSync(join(SKILLS, 'review-code/playbooks/full-review.md'), 'utf8');
  const flag = doc.match(/git patch-id (--\w+)/)![1];
  const patch = (indent: string): string => `diff --git a/a.py b/a.py\nindex 1..2 100644\n--- a/a.py\n+++ b/a.py\n@@ -1,1 +1,2 @@\n if admin:\n+${indent}delete_all()\n`;
  const id = (indent: string): string => execFileSync('git', ['patch-id', flag], { input: patch(indent), encoding: 'utf8' });
  assert.notEqual(id('    '), id(''));
});

test('criteria written with another list marker or under their own heading still block delivery', () => {
  const open = (body: string): string => flowGaps({ text: `# T-1: A\n\n**Status:** in-progress\n\n${body}\n## Result\n`, id: 'T-1', epic: 'e', notes: [], upTo: 'review' })
    .map((g) => g.problem).join('\n');
  for (const body of ['- [x] a\n* [ ] b\n', '+ [ ] b\n', '1. [ ] b\n', '## Acceptance criteria\n\n- [ ] b\n'])
    assert.match(open(body), /acceptance criteria not ticked \(1\): "b"/, body);
  assert.doesNotMatch(open('- [x] a\n\n## Test plan\n\n- [ ] not a criterion\n'), /not ticked/);
});

test('real tracker: an epic cut into issues is not reported as uncut', () => {
  const f = repo();
  f.put('.work/spec-index.md', '## Requirements\n| ID | Where | Status |\n|---|---|---|\n| R1.1 | a | ✅ |\n| R1.2 | b | ✅ |\n| R2.1 | c | ✅ |\n\n## Epics\n- login: R1.1–R1.2. cut. GH-4\n- pay: R2.1. not cut. see GH-9\n');
  assert.match(overview(f.work), /no ticket yet: R2\.1$/m);
  f.put('.work/tickets/e/01-GH-5-a.md', ticket({ id: 'GH-5', status: 'dropped' }).replace(/\*\*Requirements:\*\*.*/, '**Requirements:** R1.2'));
  assert.match(overview(f.work), /no ticket yet: R1\.2 R2\.1$/m, 'a dropped ticket opens its requirement again');
});

test('wizard: an .env rewrite keeps other entries whole and does not take a comment as the value', () => {
  const f = repo();
  const template = readFileSync(join(SKILLS, 'wizard/scripts/template.mts'), 'utf8');
  f.put('w.mts', `${template.slice(0, template.indexOf('async function runWizard'))}writeEnv('KEY', existing('KEY') ?? 'none');\nwriteEnv('PEM', 'new');\n`);
  f.put('.env', "PEM='first\nsecond'\nKEY=abc#1 # prod\nOTHER='it'\\''s\nhere' # keep\nBAD='open\nLAST=1\n");
  execFileSync(process.execPath, ['w.mts'], { cwd: f.root, input: '', stdio: ['pipe', 'ignore', 'ignore'] });
  assert.equal(readFileSync(join(f.root, '.env'), 'utf8'), "OTHER='it'\\''s\nhere' # keep\nBAD='open\nLAST=1\nKEY='abc#1' # prod\nPEM='new'\n");
});

test('wizard syntax check given by the skill fails on a broken script', () => {
  const code = /`node -e "([^"]+)"`/.exec(readFileSync(join(SKILLS, 'wizard/SKILL.md'), 'utf8'))![1];
  const f = repo();
  const check = (text: string): number | null => {
    f.put('w.mts', text);
    return spawnSync(process.execPath, ['-e', code.replace('<script>', 'w')], { cwd: f.root }).status;
  };
  const template = readFileSync(join(SKILLS, 'wizard/scripts/template.mts'), 'utf8');
  assert.equal(check(template), 0);
  assert.notEqual(check(`${template}\nconst = ;\n`), 0);
});
