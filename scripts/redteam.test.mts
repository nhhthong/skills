// Regression tests proving every critical Red-Team exploit is closed, plus v3.0.0 CLI features
// (--next, --review-plan, GC-proof snapshot refs, 02b split suffix).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkTickets } from '../skills/plan-tickets/scripts/check-tickets.mts';
import { codeTree, deliveryProblem, nextStep, overview, readNotes, readRequirements, reviewPlan, sensitivePathWarnings } from '../skills/session-progress/scripts/state.mts';
import { flowGaps, proofOf } from '../skills/session-progress/scripts/flow.mts';

const STATE = join(import.meta.dirname, '../skills/session-progress/scripts/state.mts');
const CHECK = join(import.meta.dirname, '../skills/plan-tickets/scripts/check-tickets.mts');

const makeRepo = (workName = '.work') => {
  const root = mkdtempSync(join(tmpdir(), 'rt-'));
  const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.email', 'rt@example.invalid');
  git('config', 'user.name', 'rt');
  const work = join(root, workName);
  mkdirSync(join(work, 'tickets/e1'), { recursive: true });
  mkdirSync(join(work, 'reviews'), { recursive: true });
  mkdirSync(join(root, 'docs/agents'), { recursive: true });
  writeFileSync(join(root, 'docs/agents/workflow.md'), '- **Mode**: `empowerment`\n- **Delivery**: `commit`\n- **Storage**: `in-repo`\n');
  writeFileSync(join(root, 'app.js'), 'export const x = 1;\n');
  writeFileSync(join(root, 'pass.cjs'), 'process.exit(0);\n');
  git('add', '-A');
  git('commit', '-qm', 'init');
  const base = git('rev-parse', '--short', 'HEAD');
  return { root, work, git, base };
};

const validTicket = (base: string, reviewed: string): string => `# T-1: Feature

**Type:** feature
**Parent:** e1
**Requirements:** R1.1
**Blocked by:** None
**Status:** in-progress
**New infrastructure:** none
**Files:** app.js
**Proof:** node pass.cjs
**Step:** deliver
**Base:** ${base}
**Baseline:** green
**Tier:** full
**Contained:** no: shared route
**Review:** subagents: Standards, Spec, Impact, Adversary
**Reviewed:** ${reviewed}

**What to build:** real feature.

- [x] Works

## Test plan

Seams: GET /x
Baseline: \`node pass.cjs\`

| What | Kind | Proof | Source |
|---|---|---|---|
| works | unit | pass.cjs | spec |

## Result

Goal: works.
Proof: \`node pass.cjs\` -> ok
Able to fail: broke app.js, saw red
Verdict: VERIFIED
Findings: 0 act on, 0 fixed, 0 kept
Applied: test-plan, review-code
`;

test('red-team A1: shadow **Type:** spike in description or fence never bypasses delivery gate', () => {
  const { root, work, base } = makeRepo();
  const file = join(work, 'tickets/e1/01-T-1-a.md');
  writeFileSync(file, `# T-1: Feature

**Type:** feature
**Status:** in-progress

**What to build:** handle tickets like:
\`\`\`md
**Type:** spike
\`\`\`
- [ ] Unchecked criterion
`);
  const prob = deliveryProblem(work, 'T-1');
  assert.ok(prob, 'shadow spike must not bypass delivery gate');
  assert.match(prob!, /Tier/);
  void base; void root;
});

test('red-team A2: assume-unchanged and symlink-to-work are caught by codeTree', () => {
  const { root, work, git, base } = makeRepo();
  const snap = codeTree(root, work)!;
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), validTicket(base, snap));
  assert.match(deliveryProblem(work, 'T-1')!, /review artifact missing/);
  writeFileSync(join(work, 'reviews/T-1.md'), `# Review T-1\n\n- **Snapshot:** ${snap}\n`);
  assert.equal(deliveryProblem(work, 'T-1'), undefined);

  git('update-index', '--assume-unchanged', 'app.js');
  writeFileSync(join(root, 'app.js'), 'evil();\n');
  assert.match(deliveryProblem(work, 'T-1')!, /assume-unchanged/);
  git('update-index', '--no-assume-unchanged', 'app.js');
  writeFileSync(join(root, 'app.js'), 'export const x = 1;\n');

  writeFileSync(join(work, 'secret.js'), '1\n');
  symlinkSync('.work/secret.js', join(root, 'link.js'));
  assert.match(deliveryProblem(work, 'T-1')!, /tracked symlink .* points into \.work/);
});

test('red-team A3: colon inside parentheses in ## Result does not hijack Proof/Findings/Verdict and URLs work', () => {
  const txt = `## Result
Proof (see: \`true\`): \`node -e "process.exit(1)"\` -> fake
Findings (target: 0 act on, 0 fixed, 0 kept): 5 act on, 0 fixed, 0 kept
Verdict (expected: VERIFIED): NOT VERIFIED
Applied: review-code
`;
  assert.deepEqual(proofOf(txt), { command: 'node -e "process.exit(1)"' });
  const urlTxt = '## Result\nProof (see https://ci.example.com): `node pass.cjs` -> ok\n';
  assert.deepEqual(proofOf(urlTxt), { command: 'node pass.cjs' });
});

test('red-team A5: fenced ## heading cannot hide unchecked criteria, trailing section cannot override Result, and prefix heading cannot hijack proofOf', () => {
  const { root, work, base } = makeRepo();
  const snap = codeTree(root, work)!;
  writeFileSync(join(work, 'reviews/T-1.md'), `# Review T-1\n\n- **Snapshot:** ${snap}\n`);
  const ticket = validTicket(base, snap);

  // Fenced ## above unchecked criterion
  const withFence = ticket.replace('- [x] Works', '```md\n## Fake Heading\n```\n- [ ] Hidden open criterion');
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), withFence);
  assert.match(deliveryProblem(work, 'T-1')!, /acceptance criteria not ticked/);

  // Trailing ## Comments cannot override NOT VERIFIED
  const withOverride = ticket.replace('Verdict: VERIFIED', 'Verdict: NOT VERIFIED') + '\n## Comments\nVerdict: VERIFIED\n';
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), withOverride);
  assert.match(deliveryProblem(work, 'T-1')!, /NOT VERIFIED/);

  // Prefix heading `## Result format` cannot hijack `## Result`
  const withPrefix = ticket.replace('## Result', '## Result format\nProof: `true` -> ok\n\n## Result').replace('Proof: `node pass.cjs`', 'Proof: `node -e "process.exit(1)"`');
  assert.deepEqual(proofOf(withPrefix), { command: 'node -e "process.exit(1)"' });
});

test('red-team A6: prose bullets in description/criteria do not trigger 2 Review lines or global not-run DoS', () => {
  const { root, work, base } = makeRepo();
  const snap = codeTree(root, work)!;
  writeFileSync(join(work, 'reviews/T-1.md'), `# Review T-1\n\n- **Snapshot:** ${snap}\n`);
  const withProse = validTicket(base, snap).replace('- [x] Works', '- [x] Works\n- [x] Review: users can submit product reviews\n- [x] Review: not-run - render grey badge');
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), withProse);
  assert.equal(deliveryProblem(work, 'T-1'), undefined);
});

test('red-team A7 & A8: custom work dir snapshots cleanly, --can-close rejects unreviewed typed, and mutually exclusive CLI flags fail', () => {
  const { root, work, base } = makeRepo('mywork');
  const snap = codeTree(root, work)!;
  writeFileSync(join(work, 'reviews/T-1.md'), `# Review T-1\n\n- **Snapshot:** ${snap}\n`);
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), validTicket(base, snap));
  assert.equal(deliveryProblem(work, 'T-1'), undefined);

  const dupFlags = spawnSync(process.execPath, [STATE, work, '--can-deliver', 'T-1', '--can-close', 'T-1'], { encoding: 'utf8' });
  assert.equal(dupFlags.status, 1);

  writeFileSync(join(root, 'docs/agents/workflow.md'), '- **Mode**: `micromanagement`\n');
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), validTicket(base, snap).replace('subagents: Standards, Spec, Impact, Adversary', 'typed'));
  assert.match(deliveryProblem(work, 'T-1', { closing: true })!, /has not reviewed/);
});

test('red-team A10 & A11: GFM leading-pipe notes, unsigned supersede rejected, readRequirements ignores Infrastructure, and 02b split suffix works', () => {
  const notes = readNotes('| D-1 | 2026-01-01 | decision | T-1 | Use sqlite |\n| D-2 | 2026-01-02 | decision | T-1 | supersedes D-1: use pg |\n');
  const gaps = flowGaps({ text: validTicket('abc1234', '0'.repeat(40)), id: 'T-1', epic: 'e1', notes, upTo: 'close' });
  assert.ok(gaps.some((g) => g.problem.includes('D-1') && g.problem.includes('D-2')));

  const infraOnly = '## Epics\n| Epic | Reqs | Status |\n|---|---|---|\n| e1 | R1.1 | cut |\n\n## Infrastructure\n| Component | First needed by | Status |\n|---|---|---|\n| Redis | T-1 | later |\n';
  assert.deepEqual(readRequirements(infraOnly), []);

  const { work } = makeRepo();
  const t = (id: string, blocked = 'None') => `# ${id}: X\n\n**Type:** feature\n**Parent:** e1\n**Requirements:** R1.1\n**Blocked by:** ${blocked}\n**Status:** ready\n**New infrastructure:** none\n**Files:** a.ts\n**Proof:** npm test\n\n- [ ] ok\n`;
  writeFileSync(join(work, 'tickets/e1/02-T-1-a.md'), t('T-1'));
  writeFileSync(join(work, 'tickets/e1/02b-T-2-b.md'), t('T-2', 'T-1'));
  writeFileSync(join(work, 'tickets/e1/03-T-3-c.md'), t('T-3', 'T-2'));
  assert.deepEqual(checkTickets(join(work, 'tickets'), { epic: 'e1/' }), []);

  // Trailing slash on nonexistent epic fails cleanly
  const badEpic = spawnSync(process.execPath, [CHECK, join(work, 'tickets'), '--epic', 'nope/'], { encoding: 'utf8' });
  assert.equal(badEpic.status, 1);
  // Unknown flag fails cleanly
  const badFlag = spawnSync(process.execPath, [CHECK, join(work, 'tickets'), '--cover', 'R1.1'], { encoding: 'utf8' });
  assert.equal(badFlag.status, 1);
});

test('v3.0.0: --next, --review-plan, and GC-proof snapshot ref pinning', () => {
  const { root, work, git, base } = makeRepo();
  const snap = codeTree(root, work, 'T-1')!;
  assert.equal(git('rev-parse', 'refs/work/snapshots/T-1'), snap);
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), validTicket(base, snap));

  const next = nextStep(work, 'T-1');
  assert.equal(next.ok, true);
  if (next.ok) {
    assert.match(next.text, /Step: deliver/);
    assert.match(next.text, /Read: references\/deliver\.md/);
  }

  const rp = reviewPlan(work, 'T-1');
  assert.equal(rp.ok, true);
  if (rp.ok) {
    assert.match(rp.text, /Axes: Standards, Spec, Impact, Adversary · Adversaries: 2/);
    assert.match(rp.text, /FindingsFile: \.work\/reviews\/T-1\.md/);
    assert.match(rp.text, /refs\/work\/snapshots\/T-1/);
  }

  // Spike does not cover R1.1 in overview
  writeFileSync(join(work, 'spec-index.md'), '## Requirements\n| ID | Where | Status |\n|---|---|---|\n| R1.1 | a | ✅ |\n\n## Metrics\n| ID | Target | Status |\n|---|---|---|\n| M1 | <100ms | ✅ |\n');
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), '# T-1: Spike\n\n**Type:** spike\n**Status:** done\n**Requirements:** R1.1\n');
  const ov = overview(work);
  assert.match(ov, /Decided, no ticket yet: R1\.1\b/);
  assert.doesNotMatch(ov, /Decided, no ticket yet:.*M1/);
});

test('reviewPlan requires Base:, reports lockfile stats, and warns on sensitive paths with zero noise', () => {
  const { root, work, git, base } = makeRepo();
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), '# T-1: Light\n\n**Type:** feature\n**Tier:** light\n**Contained:** yes: new file\n**Status:** in-progress\n');
  const noBase = reviewPlan(work, 'T-1');
  assert.equal(noBase.ok, false);
  if (!noBase.ok) assert.match(noBase.error, /Base:/);

  mkdirSync(join(root, 'src/auth'), { recursive: true });
  writeFileSync(join(root, 'src/auth/jwt.ts'), 'export const verify = () => true;\n');
  writeFileSync(join(root, 'package-lock.json'), '{"lockfileVersion":3}\n');
  writeFileSync(join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 9\n');
  writeFileSync(join(work, 'tickets/e1/01-T-1-a.md'), `# T-1: Light\n\n**Type:** feature\n**Base:** ${base}\n**Tier:** light\n**Contained:** yes: new file\n**Status:** in-progress\n`);
  const rp = reviewPlan(work, 'T-1');
  assert.equal(rp.ok, true);
  if (rp.ok) {
    assert.match(rp.text, /LockfilesChanged:.*2 files changed/);
    assert.match(rp.text, /Warning: Tier light touches sensitive paths \(src\/auth\/jwt\.ts \[auth\/access\]\)/);
  }
  void git;

  // High-signal hits
  for (const [p, cat] of [
    ['src/auth/jwt.ts', 'auth/access'],
    ['src/db/user_db.ts', 'db/migration'],
    ['prisma/schema.prisma', 'db/migration'],
    ['src/billing/stripe-webhook.ts', 'payment/billing'],
    ['.env.production', 'crypto/secrets'],
    ['src/worker/outbox.ts', 'concurrency/async'],
    ['src/authService.ts', 'auth/access'],
    ['src/auth/token.ts', 'auth/access'],
    ['src/userPermissions.ts', 'auth/access'],
    ['src/authentication/index.ts', 'auth/access'],
    ['src/PaymentService.ts', 'payment/billing'],
    ['.github/workflows/deploy.yml', 'infra/ci'],
  ] as const) {
    const hits = sensitivePathWarnings([p]);
    assert.equal(hits.length, 1, `expected sensitive hit for ${p}`);
    assert.ok(hits[0].categories.includes(cat), `expected ${cat} for ${p}`);
  }

  // Zero false positives on noisy paths & this repo's own files
  assert.deepEqual(
    sensitivePathWarnings([
      '.work/notes.md',
      'skills/session-progress/scripts/state.mts',
      'skills/review-code/references/worker.md',
      'scripts/state.test.mts',
      'docs/privacy-policy.md',
      'src/styles/tokens.css',
      'src/design-tokens.ts',
      'src/parser/tokenizer.ts',
      'src/components/feedback.tsx',
      'src/utils/sandbox.ts',
      'src/data/authors.ts',
      'src/hooks/keyboard.ts',
      'src/forms/contact-schema.ts',
      'src/components/ConfirmDeleteModal.tsx',
      'vite.config.ts',
      'tsconfig.json',
      '.env.example',
      'package-lock.json',
    ]),
    [],
  );
});
