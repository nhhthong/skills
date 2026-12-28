#!/usr/bin/env node
// Human-in-the-loop reproduction loop.
// Copy this file to `.work/proof/hitl-loop.mts`, edit the steps below, and have the USER run it in their terminal.
// Needs Node 22.18 or newer (runs TypeScript directly) and no packages.
//
// Usage:
//   node .work/proof/hitl-loop.mts
//
// Helpers:
//   await step("<instruction>")                      -> show instruction, wait for Enter
//   await capture("<KEY>", "<question>")             -> single-line answer saved to JSON output
//   await captureMultiline("<KEY>", "<question>")    -> multi-line paste ended by an empty line
//
// `capture` prints its values back to the terminal as JSON for the agent to read,
// so capture observations and leave signing in / secrets to the user as a `step`.

import { createInterface } from 'node:readline';

if (!process.stdin.isTTY && !process.env.HITL_ALLOW_PIPED) {
  console.error('hitl-loop: stdin is not an interactive terminal. Run this script in your own terminal (or set HITL_ALLOW_PIPED=1).');
  process.exit(1);
}

const rl = createInterface({ input: process.stdin });
const lines = rl[Symbol.asyncIterator]();
const captured: Record<string, string> = {};

async function readLine(prompt: string): Promise<string> {
  process.stdout.write(prompt);
  const next = await lines.next();
  if (next.done) throw new Error('unexpected end of input (stdin closed)');
  return next.value;
}

async function step(instruction: string): Promise<void> {
  console.log(`\n>>> ${instruction}`);
  await readLine('    [Enter when done] ');
}

async function capture(key: string, question: string): Promise<string> {
  console.log(`\n>>> ${question}`);
  const val = await readLine('    > ');
  captured[key] = val;
  return val;
}

async function captureMultiline(key: string, question: string): Promise<string> {
  console.log(`\n>>> ${question} (finish with an empty line)`);
  const out: string[] = [];
  for (;;) {
    const line = await readLine(out.length ? '    | ' : '    > ');
    if (line === '') break;
    out.push(line);
  }
  const val = out.join('\n');
  captured[key] = val;
  return val;
}

try {
  // --- edit below ---------------------------------------------------------

  await step('Open the app at http://localhost:3000 and sign in.');

  await capture('ERRORED', "Click the 'Export' button. Did it throw an error? (y/n)");

  await captureMultiline('ERROR_MSG', "Paste the error message or stack trace (or 'none'):");

  // --- edit above ---------------------------------------------------------

  console.log('\n--- Captured (JSON) ---');
  console.log(JSON.stringify(captured, null, 2));
} catch (err) {
  console.error(`hitl-loop: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
} finally {
  rl.close();
}
