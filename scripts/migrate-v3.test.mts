import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrateV3 } from '../skills/setup-repo/scripts/migrate-v3.mts';
import { codeTree } from '../skills/session-progress/scripts/state.mts';

const SCRIPT = join(import.meta.dirname, '../skills/setup-repo/scripts/migrate-v3.mts');

const makeLegacyRepo = (mode: 'in-repo' | 'private') => {
  const root = mkdtempSync(join(tmpdir(), 'mig-v3-'));
  const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.email', 'm@example.invalid');
  git('config', 'user.name', 'm');
  writeFileSync(join(root, 'app.js'), 'export const ok = true;\n');
  mkdirSync(join(root, '.work/tickets/e1'), { recursive: true });
  if (mode === 'in-repo') {
    mkdirSync(join(root, 'docs/agents'), { recursive: true });
    writeFileSync(
      join(root, 'docs/agents/workflow.md'),
      '- **Storage**: `in-repo`\n- **Git writes**: `run`\n- **Models**: explore sonnet; review opus\n- Next: /dev:implement-spec and dev:review-impact\n',
    );
    writeFileSync(join(root, '.gitignore'), 'node_modules/\n');
  } else {
    writeFileSync(join(root, '.work/config.md'), '- **Storage**: `private`\n- **Models**: review sonnet; adversary opus\n- See /dev:review-learn\n');
  }
  writeFileSync(join(root, '.work/notes.md'), '# Notes (format: see workflow.md)\nD-1 | 2026-01-01 | decision | T-1 | Pick sqlite\n');
  git('add', '-A');
  git('commit', '-qm', 'legacy');
  const tree = codeTree(root, join(root, '.work'))!;
  writeFileSync(
    join(root, '.work/tickets/e1/01-T-1-a.md'),
    `# T-1: Legacy\n\n**Type:** feature\n**Parent:** e1\n**Requirements:** R1.1\n**Blocked by:** #12\n**Status:** blocked\n**New infrastructure:** none\n**Files:** app.js\n**Proof:** npm test\n**Reviewed:** ${tree}\n\n- [ ] works\n\n## Result\nApplied: dev:review-impact, unslop\n`,
  );
  writeFileSync(
    join(root, '.work/tickets/e1/02-T-2-b.md'),
    `# T-2: Open\n\n**Type:** feature\n**Parent:** e1\n**Requirements:** R1.2\n**Blocked by:** None\n**Status:** in-progress\n**New infrastructure:** none\n**Files:** app.js\n**Proof:** npm test\n**Reviewed:** ${tree}\n\n- [ ] works\n\n## Result\nProof: npm test passed\nApplied: dev:plan-ticket-change\n`,
  );
  mkdirSync(join(root, '.claude/skills/verify-app'), { recursive: true });
  mkdirSync(join(root, '.claude/skills/review-impact'), { recursive: true });
  writeFileSync(join(root, '.claude/skills/review-impact/SKILL.md'), 'old\n');
  if (mode === 'in-repo') writeFileSync(join(root, 'docs/agents/domain.md'), 'Reached via `/dev:clarify-grill-docs` and `/dev:design-improve`.\n');
  return { root, git, tree };
};

test('migrate-v3 dry-run makes no writes, --apply migrates config, tickets, gitignore, notes, and pins refs idempotently', () => {
  const { root, git, tree } = makeLegacyRepo('in-repo');
  const v2Test = readFileSync(join(root, '.work/tickets/e1/02-T-2-b.md'), 'utf8').replace('## Result', '## Test plan (added by /dev:implement-ticket)\n\nSeams: GET /a\n\n## Result');
  writeFileSync(join(root, '.work/tickets/e1/02-T-2-b.md'), v2Test);
  const dry = migrateV3(root, { apply: false });
  assert.ok(dry.changes.length >= 4);
  assert.equal(dry.pinnedRefs.length, 1);
  assert.ok(readFileSync(join(root, 'docs/agents/workflow.md'), 'utf8').includes('sonnet'));

  const applied = migrateV3(root, { apply: true });
  assert.equal(applied.applied, true);

  const wf = readFileSync(join(root, 'docs/agents/workflow.md'), 'utf8');
  assert.doesNotMatch(wf, /empowerment/, 'the script never chooses the Mode');
  assert.ok(applied.warnings.some((w) => w.includes('No Mode line')));
  assert.match(wf, /explore fast; review strong/);
  assert.match(wf, /implement-epic and review-code/);
  assert.doesNotMatch(wf, /\/dev:|dev:/);
  assert.match(readFileSync(join(root, '.work/tickets/e1/02-T-2-b.md'), 'utf8'), /^## Test plan$/m);

  assert.match(readFileSync(join(root, '.gitignore'), 'utf8'), /\.work\/proof\//);
  for (const line of ['.work/handoff*', '.work/reports/', '.work/reviews/*-raw.md']) {
    assert.ok(readFileSync(join(root, '.gitignore'), 'utf8').split('\n').includes(line), line);
  }
  const t1 = readFileSync(join(root, '.work/tickets/e1/01-T-1-a.md'), 'utf8');
  assert.match(t1, /\*\*Status:\*\* waiting/);
  assert.match(t1, /Applied: review-code, technical-writing/);
  assert.equal(git('rev-parse', 'refs/work/snapshots/T-2'), tree);

  assert.ok(applied.warnings.some((w) => w.includes('D-1')));
  assert.ok(applied.warnings.some((w) => w.includes('#12')));
  assert.ok(applied.warnings.some((w) => w.includes('Tier')));
  assert.ok(applied.warnings.some((w) => w.includes('backticks')));
  assert.ok(applied.warnings.some((w) => w.includes('.claude/skills/verify-app')));
  assert.ok(applied.warnings.some((w) => w.includes('npx skills remove review-impact')));
  assert.equal(readFileSync(join(root, 'docs/agents/domain.md'), 'utf8'), 'Reached via `clarify-grill` and `design-deepen`.\n');

  // Second run is a no-op for file edits.
  const second = migrateV3(root, { apply: true });
  assert.deepEqual(second.changes, []);
});

test('migrate-v3 handles Storage: private and CLI flags cleanly', () => {
  const { root } = makeLegacyRepo('private');
  const cli = spawnSync(process.execPath, [SCRIPT, root, '--apply'], { encoding: 'utf8' });
  assert.equal(cli.status, 0);
  assert.match(cli.stdout, /APPLIED/);
  assert.match(readFileSync(join(root, '.work/config.md'), 'utf8'), /docs-walkthrough/);
  assert.match(readFileSync(join(root, '.work/notes.md'), 'utf8'), /see \.work\/config\.md/);
  const conflict = spawnSync(process.execPath, [SCRIPT, root, '--apply', '--dry-run'], { encoding: 'utf8' });
  assert.equal(conflict.status, 1);
});
