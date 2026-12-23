// Claude Code PreToolUse hook: refuses a `git commit` while the code of a ticket has not passed the review gate
// (`commitProblem` in state.mts). Exit 2 blocks the call and shows the reason to the agent.
// Anything it cannot work out lets the call through: a broken hook must not stop work in every repo.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { commitProblem } from './state.mts';

const COMMIT = /\bgit\b(?:\s+-[Cc]\s+(?:"[^"]*"|'[^']*'|\S+))*\s+commit(?![\w-])/;

try {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  if (COMMIT.test(input.tool_input?.command ?? '')) {
    const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: input.cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const work = join(root, '.work');
    const problem = existsSync(work) ? commitProblem(work) : undefined;
    if (problem) {
      console.error(`review gate: no commit. ${problem}. Fill the ticket file first, then commit in a command of its own.`);
      process.exit(2);
    }
  }
} catch {
  process.exit(0);
}
