// Checks that every place listing the skills agrees with the skill folders,
// that every leaf under playbooks/ or references/ is reachable from its own SKILL.md,
// and that SKILL.md files stay within the v3.0.0 size and description budgets.
// Run: node scripts/check-skills.mts  (Node 22.18 or newer, no packages)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SKILLS = join(ROOT, 'skills');
const DESCRIPTION_MAX = 250;
const SKILL_MAX_LINES = 85;
const SKILL_MAX_BYTES = 6500;

const errors: string[] = [];
const fail = (msg: string): void => { errors.push(msg); };
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8');

function frontmatter(text: string): Record<string, string> {
  const match = /^---\n([\s\S]*?)\n---/.exec(text);
  const fields: Record<string, string> = {};
  if (!match) return fields;
  for (const line of match[1].split('\n')) {
    const kv = /^([a-z-]+):\s*(.*)$/.exec(line);
    if (kv) fields[kv[1]] = kv[2].replace(/^"(.*)"$/, '$1');
  }
  return fields;
}

const yamlProblem = (value: string): string | undefined => {
  if (/^"/.test(value)) return /^"(?:[^"\\]|\\["\\/nt])*"$/.test(value) ? undefined : 'has a broken double-quoted value';
  if (/^\[.*\]$/.test(value)) return undefined;
  return /:(\s|$)|\s#|^[[\]{},&*!|>'%@`#]|^[-?]\s/.test(value) ? 'must be in double quotes to be valid YAML' : undefined;
};

const names = readdirSync(SKILLS, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const typed = new Map<string, boolean>();

for (const name of names) {
  const skillPath = `skills/${name}/SKILL.md`;
  if (!existsSync(join(ROOT, skillPath))) { fail(`${skillPath}: missing`); continue; }
  const text = read(skillPath);
  const lineCount = text.split('\n').length;
  const byteCount = Buffer.byteLength(text, 'utf8');
  if (lineCount > SKILL_MAX_LINES) fail(`${skillPath}: ${lineCount} lines exceeds v3 budget of ${SKILL_MAX_LINES}`);
  if (byteCount > SKILL_MAX_BYTES) fail(`${skillPath}: ${byteCount} bytes exceeds v3 budget of ${SKILL_MAX_BYTES}`);

  const raw = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
  for (const [, key, value] of raw.matchAll(/^\s*([a-z-]+):[ \t]+(.+)$/gm)) {
    const problem = yamlProblem(value.trim());
    if (problem) fail(`${skillPath}: ${key} ${problem}`);
  }
  const fm = frontmatter(text);
  if (fm.name !== name) fail(`${skillPath}: name is "${fm.name}", folder is "${name}"`);
  const description = fm.description ?? '';
  if (!description) fail(`${skillPath}: no description`);
  if (description.length > DESCRIPTION_MAX) {
    fail(`${skillPath}: description is ${description.length} characters, budget is ${DESCRIPTION_MAX}`);
  }
  const isTyped = fm['disable-model-invocation'] === 'true';
  typed.set(name, isTyped);

  const yamlPath = `skills/${name}/agents/openai.yaml`;
  if (!existsSync(join(ROOT, yamlPath))) { fail(`${yamlPath}: missing`); continue; }
  const yamlTyped = /allow_implicit_invocation:\s*false/.test(read(yamlPath));
  if (yamlTyped !== isTyped) {
    fail(`${yamlPath}: allow_implicit_invocation ${yamlTyped ? 'false' : 'not false'}, but SKILL.md says ${isTyped ? 'typed' : 'auto'}`);
  }
}

// .claude-plugin/plugin.json
const manifest = JSON.parse(read('.claude-plugin/plugin.json')) as { name?: string; version?: string; skills?: string[] };
const listed = (manifest.skills ?? []).map((p) => p.replace(/^\.\/skills\//, ''));
for (const name of names) if (!listed.includes(name)) fail(`plugin.json: "./skills/${name}" missing`);
for (const name of listed) if (!names.includes(name)) fail(`plugin.json: "./skills/${name}" has no folder`);

// .antigravity-plugin/plugin.json
const agyPath = '.antigravity-plugin/plugin.json';
if (!existsSync(join(ROOT, agyPath))) {
  fail(`${agyPath}: missing`);
} else {
  const agy = JSON.parse(read(agyPath)) as {
    name?: string;
    displayName?: string;
    version?: string;
    description?: string;
    suggestedPrompts?: string[];
  };
  if (!agy.name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(agy.name)) {
    fail(`${agyPath}: name "${agy.name ?? ''}" must be lowercase kebab-case`);
  } else if (manifest.name && agy.name !== manifest.name) {
    fail(`${agyPath}: name "${agy.name}" disagrees with .claude-plugin/plugin.json "${manifest.name}"`);
  }
  if (!agy.displayName) fail(`${agyPath}: missing displayName`);
  if (!agy.description) fail(`${agyPath}: missing description`);
  if (manifest.version && agy.version !== manifest.version) {
    fail(`${agyPath}: version "${agy.version ?? ''}" disagrees with .claude-plugin/plugin.json "${manifest.version}"`);
  }
  if (agy.suggestedPrompts && agy.suggestedPrompts.length > 3) {
    fail(`${agyPath}: suggestedPrompts has ${agy.suggestedPrompts.length} items, max is 3`);
  }
}

// skills/ask-me/references/skills.md: each skill once, with the right (type) or (auto) mark.
const catalogPath = 'skills/ask-me/references/skills.md';
if (!existsSync(join(ROOT, catalogPath))) {
  fail(`${catalogPath}: missing`);
} else {
  const catalog = read(catalogPath);
  const catalogMarks = new Map<string, string[]>();
  for (const m of catalog.matchAll(/`\/?([a-z-]+)` \((type|auto)\)/g)) {
    catalogMarks.set(m[1], [...(catalogMarks.get(m[1]) ?? []), m[2]]);
  }
  for (const name of names) {
    const marks = catalogMarks.get(name) ?? [];
    if (marks.length !== 1) { fail(`${catalogPath}: "${name}" listed ${marks.length} times`); continue; }
    const want = typed.get(name) ? 'type' : 'auto';
    if (marks[0] !== want) fail(`${catalogPath}: "${name}" marked (${marks[0]}), SKILL.md says (${want})`);
  }
  for (const name of catalogMarks.keys()) if (!names.includes(name)) fail(`${catalogPath}: "${name}" has no folder`);
}

// README.md: each skill linked once, "(you type)" exactly for typed skills, and the count.
const readme = read('README.md');
for (const name of names) {
  const line = readme.split('\n').find((l) => l.includes(`(skills/${name}/SKILL.md)`));
  if (!line) { fail(`README.md: no line linking skills/${name}/SKILL.md`); continue; }
  const saysTyped = line.includes('(you type)');
  if (saysTyped !== typed.get(name)) {
    fail(`README.md: "${name}" ${saysTyped ? 'says' : 'does not say'} (you type), SKILL.md says ${typed.get(name) ? 'typed' : 'auto'}`);
  }
}
const count = /(\d+) small skills/.exec(readme);
if (!count || Number(count[1]) !== names.length) {
  fail(`README.md: says ${count ? count[1] : 'no'} small skills, there are ${names.length}`);
}

// Leaves: relative links resolve, every leaf under a skill is reachable from its OWN SKILL.md, no stale `dev:` prefixes.
const posix = (p: string): string => p.split(sep).join('/');
const markdown = readdirSync(SKILLS, { recursive: true, encoding: 'utf8' })
  .filter((p) => p.endsWith('.md'))
  .map((p) => posix(join('skills', p)));
const FENCE = /^[ \t]*(`{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm;
const LINK = /\]\(([^)\s#]+)(?:#[^)]*)?\)/g;
const links = new Map<string, string[]>();
// Skills merged or renamed in v3. `unslop` is still a reference file, so only its use as a skill counts.
const RETIRED = [
  'clarify-explain', 'clarify-grill-docs', 'design-improve', 'explore-research', 'implement-spec', 'plan-ticket-change',
  'review-impact', 'review-learn', 'session-handoff', 'setup-need-install', 'unslop',
];
const retired = new RegExp(`(?<![\\w/.-])(?:${RETIRED.join('|')})(?![\\w-]|\\.md)`, 'g');
const FAMILIES = [...new Set(names.map((n) => n.split('-')[0]))].join('|');
const SHARED = /(?:^|[\s(`])(?:\.\.\/)+(?:shared|docs)\//;
for (const path of markdown) {
  const prose = read(path).replace(FENCE, '');
  const out: string[] = [];
  for (const m of prose.matchAll(LINK)) {
    const target = m[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    const resolved = posix(relative(ROOT, join(ROOT, dirname(path), target)));
    if (!existsSync(join(ROOT, resolved))) fail(`${path}: link to "${target}" does not resolve`);
    else out.push(resolved);
  }
  links.set(path, out);
  for (const m of prose.matchAll(retired)) fail(`${path}: names "${m[0]}", a skill that was merged or renamed`);
  for (const m of prose.matchAll(new RegExp(`\`((?:${FAMILIES})-[a-z][a-z-]*)(?=[\` ])`, 'g'))) {
    if (!names.includes(m[1])) fail(`${path}: \`${m[1]}\` is not a skill`);
  }
  // An agent cannot start a typed skill, so no skill may tell it to call one.
  for (const m of prose.matchAll(/\bcall `([a-z-]+)/gi)) {
    if (typed.get(m[1])) fail(`${path}: calls "${m[1]}", which only the user can start`);
  }
  // `npx skills add` copies the skill folders and nothing beside them.
  for (const target of out) if (!target.startsWith('skills/')) fail(`${path}: links to ${target}, which is not installed with the skills`);
  if (SHARED.test(prose)) fail(`${path}: uses a file outside skills/, which is not installed with the skills`);
  // The adapter for Claude Code is where its prefix is explained.
  if (path !== 'skills/setup-repo/references/harness/claude-code.md') for (const m of prose.matchAll(/\bdev:([a-z][a-z-]*[a-z])(?![-\w])/g)) {
    fail(`${path}: uses Claude-specific prefix "dev:${m[1]}" (use host-agnostic "${m[1]}"; host syntax belongs in setup-repo/references/harness/)`);
  }
}

// Check reachability per skill: every leaf inside skills/<name>/ must be reachable from skills/<name>/SKILL.md.
for (const name of names) {
  const rootSkill = `skills/${name}/SKILL.md`;
  const reached = new Set<string>();
  const queue = [rootSkill];
  for (let path = queue.pop(); path !== undefined; path = queue.pop()) {
    if (reached.has(path)) continue;
    reached.add(path);
    queue.push(...(links.get(path) ?? []).filter((t) => t.startsWith(`skills/${name}/`)));
  }
  for (const path of markdown.filter((p) => p.startsWith(`skills/${name}/`))) {
    if (!reached.has(path)) fail(`${path}: leaf file not reachable from ${rootSkill}`);
  }
}

// A command written as `<skills>/<path>` runs a file that is there.
for (const path of markdown) {
  for (const m of read(path).matchAll(/<skills(?: folder)?>\/([\w./-]+\.(?:mts|sh|md))/g)) {
    if (!existsSync(join(SKILLS, m[1]))) fail(`${path}: "<skills>/${m[1]}" does not exist`);
  }
}

if (errors.length) {
  console.error(`check-skills: ${errors.length} problem(s)`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`check-skills: ${names.length} skills agree across SKILL.md, openai.yaml, plugin.json, skills.md and README.md`);
