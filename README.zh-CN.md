<div align="center">

<img src="resources/banner.png" alt="Skills for Standard Developer: clarify, challenge, plan, implement, prove, review" width="100%">

<br>

[![Antigravity plugin](https://img.shields.io/badge/Antigravity-plugin-4285F4?logo=google&logoColor=white)](https://antigravity.google/docs/build-plugins/)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?logo=anthropic&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-3.0.0-2F5BFF)](CHANGELOG.md)
[![Skills](https://img.shields.io/badge/skills-31-6A3DF0)](#技能列表)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A522.18-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)

**从空目录或大型代码库中的一个工单出发，交付可验证的成果。**

[快速开始](#快速开始) · [概览](#概览) · [在新会话中继续](#在新会话中继续) · [技能列表](#技能列表) · [更新日志](CHANGELOG.md)

[English](README.md) · [Tiếng Việt](README.vi.md) · [繁體中文](README.zh-TW.md) · 简体中文

</div>

---

## 概览

`dev` 是适用于 Antigravity、Claude Code 和 Codex 的 31 个精简工程技能插件：明确需求、实证反驳高风险计划、切分工单、带证明实现、独立评审并保留可续接记录。

## 快速开始

```bash
agy plugin install https://github.com/nhhthong/skills     # Antigravity
claude plugin marketplace add nhhthong/skills && claude plugin install dev@nhhthong-skills   # Claude Code
```

在 Antigravity 中使用 `/<name>`，Claude Code 中使用 `/dev:<name>`，Codex 中使用 `$<name>`（详见 [`skills/setup-repo/references/harness/`](skills/setup-repo/references/harness/antigravity.md)）。

## 在新会话中继续

```bash
node skills/session-progress/scripts/state.mts
node skills/session-progress/scripts/state.mts --next T-4
node skills/session-progress/scripts/state.mts --review-plan T-4
node skills/session-progress/scripts/state.mts --can-deliver T-4
```

## 技能列表

<details>
<summary>全部 31 个技能</summary>

**Setup**：[`setup-repo`](skills/setup-repo/SKILL.md) (手动) · [`setup-verify`](skills/setup-verify/SKILL.md) (手动)

**Clarify**：[`clarify-grill`](skills/clarify-grill/SKILL.md) (自动) · [`clarify-domain`](skills/clarify-domain/SKILL.md) (自动) · [`clarify-ask`](skills/clarify-ask/SKILL.md) (手动)

**Explore**：[`explore-decide`](skills/explore-decide/SKILL.md) (自动) · [`explore-how`](skills/explore-how/SKILL.md) (自动) · [`explore-why`](skills/explore-why/SKILL.md) (自动) · [`explore-prototype`](skills/explore-prototype/SKILL.md) (自动)

**Plan**：[`plan-spec`](skills/plan-spec/SKILL.md) (自动) · [`plan-challenge`](skills/plan-challenge/SKILL.md) (自动) · [`plan-tickets`](skills/plan-tickets/SKILL.md) (自动)

**Implement**：[`implement-ticket`](skills/implement-ticket/SKILL.md) (自动) · [`implement-epic`](skills/implement-epic/SKILL.md) (自动)

**Test & Perf**：[`test-plan`](skills/test-plan/SKILL.md) (自动) · [`test-tdd`](skills/test-tdd/SKILL.md) (自动) · [`test-benchmark`](skills/test-benchmark/SKILL.md) (自动) · [`perf-hillclimb`](skills/perf-hillclimb/SKILL.md) (手动)

**Debug**：[`debug-diagnose`](skills/debug-diagnose/SKILL.md) (自动)

**Review**：[`review-code`](skills/review-code/SKILL.md) (自动) · [`review-pr`](skills/review-pr/SKILL.md) (自动)

**Design**：[`design-deepen`](skills/design-deepen/SKILL.md) (手动) · [`design-modules`](skills/design-modules/SKILL.md) (自动) · [`design-types`](skills/design-types/SKILL.md) (自动)

**Session**：[`session-progress`](skills/session-progress/SKILL.md) (自动) · [`session-retro`](skills/session-retro/SKILL.md) (手动)

**Docs & Utils**：[`technical-writing`](skills/technical-writing/SKILL.md) (自动) · [`docs-walkthrough`](skills/docs-walkthrough/SKILL.md) (自动) · [`agent-docs`](skills/agent-docs/SKILL.md) (手动) · [`wizard`](skills/wizard/SKILL.md) (手动) · [`ask-me`](skills/ask-me/SKILL.md) (手动)

</details>

## 开发

```bash
npm install && npm test
```

[CHANGELOG](CHANGELOG.md) · [CREDITS](CREDITS.md) · [Harness Adapters](skills/setup-repo/references/harness/antigravity.md)
