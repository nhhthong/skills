<div align="center">

<img src="resources/banner.png" alt="Skills for Standard Developer: clarify, challenge, plan, implement, prove, review" width="100%">

<br>

[![Antigravity plugin](https://img.shields.io/badge/Antigravity-plugin-4285F4?logo=google&logoColor=white)](https://antigravity.google/docs/build-plugins/)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?logo=anthropic&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-3.0.0-2F5BFF)](CHANGELOG.md)
[![Skills](https://img.shields.io/badge/skills-31-6A3DF0)](#技能列表)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A522.18-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)

**從空資料夾或大型程式碼庫中的一張工單出發，交付可驗證的成果。**

[快速開始](#快速開始) · [概覽](#概覽) · [在新工作階段中繼續](#在新工作階段中繼續) · [技能列表](#技能列表) · [更新日誌](CHANGELOG.md)

[English](README.md) · [Tiếng Việt](README.vi.md) · 繁體中文 · [简体中文](README.zh-CN.md)

</div>

---

## 概覽

`dev` 是適用於 Antigravity、Claude Code 與 Codex 的 31 個精簡工程技能外掛：明確需求、實證反駁高風險計畫、切分工單、帶證明實作、獨立審查並保留可續接紀錄。

## 快速開始

```bash
agy plugin install https://github.com/nhhthong/skills     # Antigravity
claude plugin marketplace add nhhthong/skills && claude plugin install dev@nhhthong-skills   # Claude Code
```

在 Antigravity 中使用 `/<name>`，Claude Code 中使用 `/dev:<name>`，Codex 中使用 `$<name>`（詳見 [`skills/setup-repo/references/harness/`](skills/setup-repo/references/harness/antigravity.md)）。

## 在新工作階段中繼續

```bash
node skills/session-progress/scripts/state.mts
node skills/session-progress/scripts/state.mts --next T-4
node skills/session-progress/scripts/state.mts --review-plan T-4
node skills/session-progress/scripts/state.mts --can-deliver T-4
```

## 技能列表

<details>
<summary>全部 31 個技能</summary>

**Setup**：[`setup-repo`](skills/setup-repo/SKILL.md) (手動) · [`setup-verify`](skills/setup-verify/SKILL.md) (手動)

**Clarify**：[`clarify-grill`](skills/clarify-grill/SKILL.md) (自動) · [`clarify-domain`](skills/clarify-domain/SKILL.md) (自動) · [`clarify-ask`](skills/clarify-ask/SKILL.md) (手動)

**Explore**：[`explore-decide`](skills/explore-decide/SKILL.md) (自動) · [`explore-how`](skills/explore-how/SKILL.md) (自動) · [`explore-why`](skills/explore-why/SKILL.md) (自動) · [`explore-prototype`](skills/explore-prototype/SKILL.md) (自動)

**Plan**：[`plan-spec`](skills/plan-spec/SKILL.md) (自動) · [`plan-challenge`](skills/plan-challenge/SKILL.md) (自動) · [`plan-tickets`](skills/plan-tickets/SKILL.md) (自動)

**Implement**：[`implement-ticket`](skills/implement-ticket/SKILL.md) (自動) · [`implement-epic`](skills/implement-epic/SKILL.md) (自動)

**Test & Perf**：[`test-plan`](skills/test-plan/SKILL.md) (自動) · [`test-tdd`](skills/test-tdd/SKILL.md) (自動) · [`test-benchmark`](skills/test-benchmark/SKILL.md) (自動) · [`perf-hillclimb`](skills/perf-hillclimb/SKILL.md) (手動)

**Debug**：[`debug-diagnose`](skills/debug-diagnose/SKILL.md) (自動)

**Review**：[`review-code`](skills/review-code/SKILL.md) (自動) · [`review-pr`](skills/review-pr/SKILL.md) (自動)

**Design**：[`design-deepen`](skills/design-deepen/SKILL.md) (手動) · [`design-modules`](skills/design-modules/SKILL.md) (自動) · [`design-types`](skills/design-types/SKILL.md) (自動)

**Session**：[`session-progress`](skills/session-progress/SKILL.md) (自動) · [`session-retro`](skills/session-retro/SKILL.md) (手動)

**Docs & Utils**：[`technical-writing`](skills/technical-writing/SKILL.md) (自動) · [`docs-walkthrough`](skills/docs-walkthrough/SKILL.md) (自動) · [`agent-docs`](skills/agent-docs/SKILL.md) (手動) · [`wizard`](skills/wizard/SKILL.md) (手動) · [`ask-me`](skills/ask-me/SKILL.md) (手動)

</details>

## 開發

```bash
npm install && npm test
```

[CHANGELOG](CHANGELOG.md) · [CREDITS](CREDITS.md) · [Harness Adapters](skills/setup-repo/references/harness/antigravity.md)
