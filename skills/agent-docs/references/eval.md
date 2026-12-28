# Evaluating agent docs (blinded A/B protocol)

An edit to a skill or `AGENTS.md` is a hypothesis until behavior changes. Use this blinded A/B protocol to test whether a rule or skill actually improves outcomes rather than adding context load.

## 1. Realistic prompts (ban meta-words)

- Write task prompts the way a real user writes them ("add rate limiting to `/login`", "fix the flaky checkout test").
- Ban meta-words that leak the experiment ("follow the skill", "use best practices", "apply rule 3", or naming the skill under test when evaluating `auto` triggering).

## 2. Grade observable artifacts, not self-report

- Score the final **code shape** (diffs, tests, static checks, file structure) and **execution transcripts** (tool calls, commands run, bugs caught).
- Never grade from the agent's closing summary or self-assessment; models routinely claim compliance they did not perform.

## 3. Blinded A/B judging with order swap

- Strip identifiers that reveal which run had the doc change (variant A vs variant B).
- When using a judge (human or model), evaluate every pair twice in **swapped order** (A-then-B and B-then-A) to cancel position bias. Count a win only when the preference holds across both orders; treat flips as ties.

## 4. Leave-one-out ablations

- To spot no-op rules or dead sections, remove one rule or block at a time and re-run against the same task suite.
- If removing a rule causes no measurable drop in code shape or transcript quality, delete it permanently.

## 5. Multi-trial replication (`k >= 2`)

- Run at least `k >= 2` independent trials per condition on each task (more for high-variance tasks) so a single lucky run is not mistaken for a real gain.

## 6. Intention-to-treat (ITT) reporting

- Report every launched trial in the denominator, including timeouts, tool errors, and abandoned runs.
- Never drop failing runs as "flukes" or cherry-pick the cleanest transcript. A doc change that raises peak quality while increasing failure rate is a regression unless the failure mode is fixed.
