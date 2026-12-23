<div align="center">

<img src="resources/banner.png" alt="Skills for Standard Developer: 澄清、规划、实现、验证、审查" width="100%">

<br>

[![Antigravity plugin](https://img.shields.io/badge/Antigravity-plugin-4285F4?logo=google&logoColor=white)](https://antigravity.google/docs/build-plugins/)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?logo=anthropic&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-2.4.0-2F5BFF)](CHANGELOG.md)
[![Skills](https://img.shields.io/badge/skills-37-6A3DF0)](#技能列表)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A522.18-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)

**从一个空文件夹，或大型代码库中的一个工单（ticket），到可验证的交付成果。**

[快速开始](#快速开始) · [总览](#总览) · [在新会话中继续](#在新会话中继续) · [技能列表](#技能列表) · [更新日志](CHANGELOG.md)

[English](README.md) · [Tiếng Việt](README.vi.md) · [繁體中文](README.zh-TW.md) · 简体中文

</div>

---

## 总览

`dev` 是一个适用于 Antigravity 和 Claude Code 的插件，包含 37 个精简技能（skill）：对齐需求与设计、拆分为工单、基于验证证据实现、进行审查（review），并留下可供下一次会话无缝接手的记录。

- **以证据说话，而非口头宣称。** 只有在先前见过失败后，对真实代码运行命令并输出 `VERIFIED` 时，一个工单才算完成。
- **按风险调整流程。** 单行修改只需运行现有构建；涉及存储数据、外部调用方或资金时，则按风险编写测试并进行更深入的审查。
- **独立审查。** 高风险工单由 3 至 5 个未参与编写代码的子代理审查。若子代理无法启动，工作会停止并等待你决定。
- **低成本接续工作。** 笔记、工单和规格索引（spec index）均保存在 `.work/` 目录下；运行一条命令即可掌握当前进度。
- **由你决定自主程度。** `micromanagement` 模式会先询问你并打印 git 命令供你执行；`empowerment` 模式则由代理自主决策、以 `ASK:` 记录每个选择并自动提交。两种模式在删除数据、执行共享迁移、部署或向客户发送消息前都会停下来确认。

## 快速开始

### Antigravity 与 Antigravity CLI (`agy`)

**原生插件（推荐）：**

```bash
agy plugin install https://github.com/nhhthong/skills
agy plugin list
```

或从本地克隆安装：

```bash
git clone https://github.com/nhhthong/skills.git
agy plugin install ./skills
```

**通过 `skills` CLI：**

```bash
npx skills add nhhthong/skills -a antigravity      # 当前项目 (.agents/skills/)
npx skills add nhhthong/skills -a antigravity -g   # 全局 (~/.gemini/antigravity/skills/)
```

**手动安装 / 符号链接（symlink）：**

```bash
git clone https://github.com/nhhthong/skills.git ~/nhhthong-skills
mkdir -p .agents/skills
ln -s ~/nhhthong-skills/skills/* .agents/skills/
```

### Claude Code

```bash
claude plugin marketplace add nhhthong/skills
claude plugin install dev@nhhthong-skills
```

更新插件（完成后重启 Claude Code）：

```bash
claude plugin marketplace update nhhthong-skills
claude plugin update dev@nhhthong-skills
```

### 在你的项目中使用

在 Antigravity / Antigravity CLI 中，使用 `/<skill-name>` 调用技能（例如 `/setup-repo`）。在 Claude Code 中，请加上前缀 `/dev:`（例如 `/dev:setup-repo`）：

```text
/setup-repo                      每个仓库运行一次：设置存储位置、交付方式、跟踪工具与模式
/implement-ticket <工单内容>      将单个工单推进至已验证的提交
/ask-me <你想做的事情>            不确定该用哪个？获取按顺序执行的技能清单
```

全新想法或规格：`setup-repo` → `clarify-grill-docs` → `plan-spec` → `plan-tickets` → `implement-ticket`。休息后回到项目：`session-progress`，然后 `implement-ticket`。

## 在新会话中继续

```bash
node skills/session-progress/state.mts               # 显示配置、git 状态、epic、工单、未决事项与下一步命令
node skills/session-progress/state.mts --ticket T-4  # 查看单个工单、对应需求条目及相关约束笔记
node skills/session-progress/state.mts --can-deliver T-4  # 该工单能否交付？缺少审查、自审或子代理审查后代码有改动、或重新运行 Proof 命令失败时以 1 退出（已提交的工单用 --can-close，不比较代码）
```

## 技能列表

在 Antigravity 中使用 `/<name>` 调用，或在 Claude Code 中使用 `/dev:<name>`。**手动触发（you type）** 技能仅在你明确调用时运行；**代理触发（agent）** 技能也可在适当时机自动启动。

<details>
<summary>全部 37 个技能</summary>

**Setup（环境配置）**：准备仓库、本地环境与驱动应用的方式

- [`setup-repo`](skills/setup-repo/SKILL.md) (手动触发): 选择存储位置、交付方式、issue 跟踪工具与领域文档。
- [`setup-need-install`](skills/setup-need-install/SKILL.md) (手动触发): 推荐需要额外安装的辅助工具。
- [`setup-verify`](skills/setup-verify/SKILL.md) (手动触发): 生成可驱动真实应用的验证技能；使用 `refresh` 可更新。

**Clarify（需求澄清）**：对齐要构建的内容

- [`clarify-grill-docs`](skills/clarify-grill-docs/SKILL.md) (手动触发): 通过访谈直到设计稳定；记录专有名词与决策。
- [`clarify-ask`](skills/clarify-ask/SKILL.md) (手动触发): 将一个问题整理成给他人填写的问卷。
- [`clarify-explain`](skills/clarify-explain/SKILL.md) (手动触发): 当对方没有理解时，重新组织并传达信息。
- [`clarify-grill`](skills/clarify-grill/SKILL.md) (代理触发): 多轮提问访谈，每题均附带推荐答案。
- [`clarify-domain`](skills/clarify-domain/SKILL.md) (代理触发): 检验领域术语，确保每个术语与决策只记录一次。

**Explore（探索研究）**：动手实现前先厘清问题

- [`explore-decide`](skills/explore-decide/SKILL.md) (代理触发): 研究技术选型并推荐单一最佳方案。
- [`explore-how`](skills/explore-how/SKILL.md) (代理触发): 解释代码中某个模块的工作方式。
- [`explore-research`](skills/explore-research/SKILL.md) (代理触发): 从一手资料来源整理附带出处的调研结论。
- [`explore-prototype`](skills/explore-prototype/SKILL.md) (代理触发): 为验证设计问题创建一次性原型（prototype）。
- [`explore-why`](skills/explore-why/SKILL.md) (代理触发): 说明代码为何如此组织，严格区分“已知事实”与“推断”。

**Plan（规划拆解）**：从需求来源拆解为工单

- [`plan-spec`](skills/plan-spec/SKILL.md) (代理触发): 创建规格索引或完整规格；未确定事项保持开放状态。
- [`plan-tickets`](skills/plan-tickets/SKILL.md) (代理触发): 生成经过 lint 检查的 epic 与 tracer-bullet 工单；大型 epic 会以两种方式草拟对比。
- [`plan-ticket-change`](skills/plan-ticket-change/SKILL.md) (代理触发): 拆分、取消或重新打开工单。

**Implement（实现开发）**：开始构建

- [`implement-ticket`](skills/implement-ticket/SKILL.md) (代理触发): 完成单个工单并输出提交；支持中断后续接。
- [`implement-spec`](skills/implement-spec/SKILL.md) (代理触发): 利用并行子代理（subagents）实现整份规格。

**Test（测试验证）**：与变更规模相称的验证证据

- [`test-plan`](skills/test-plan/SKILL.md) (代理触发): 规划工单所需的最小验证证据。
- [`test-tdd`](skills/test-tdd/SKILL.md) (代理触发): 红绿循环（Red-Green），一次推进一个切片。
- [`test-benchmark`](skills/test-benchmark/SKILL.md) (代理触发): 在汇报性能数据前严格校验数据可靠性。

**Debug（调试诊断）**：找出棘手 Bug 的根本原因

- [`debug-diagnose`](skills/debug-diagnose/SKILL.md) (代理触发): 复现错误循环、提出假设、修复并记录每次尝试。

**Review（审查检视）**：检查产出质量

- [`review-code`](skills/review-code/SKILL.md) (代理触发): 依据 Standards 与 Spec 审查；高风险工单额外执行 Adversary；改动影响到外部时，再执行 Impact。
- [`review-impact`](skills/review-impact/SKILL.md) (代理触发): 通过实际运行代码，验证变更是否影响 diff 之外的功能。
- [`review-learn`](skills/review-learn/SKILL.md) (代理触发): 为已完成的工单或 epic 整理学习笔记。
- [`review-pr`](skills/review-pr/SKILL.md) (代理触发): 生成 PR 说明：可视化摘要、验证证据与合并风险。

**Design（架构设计）**：深层模块、清晰边界、诚实类型

- [`design-improve`](skills/design-improve/SKILL.md) (手动触发): 找出需要深化的模块并逐步引导重构。
- [`design-modules`](skills/design-modules/SKILL.md) (代理触发): 深层模块（deep modules）与接缝（seams）的词汇表及危险信号。
- [`design-types`](skills/design-types/SKILL.md) (代理触发): TypeScript 类型纪律；处理 `.ts` 文件时自动加载。

**Session（会话与交接）**：进度状态、交接文档、回顾改进

- [`session-progress`](skills/session-progress/SKILL.md) (代理触发): 用一条命令查看当前进度与下一步行动。
- [`session-handoff`](skills/session-handoff/SKILL.md) (代理触发): 生成可供其他代理接手工作的交接文档。
- [`session-retro`](skills/session-retro/SKILL.md) (手动触发): 改进代理的工作环境，优先处理最严重的问题。

**Other（其他）**：导航、人工步骤、为代理编写文档

- [`ask-me`](skills/ask-me/SKILL.md) (手动触发): 说出你的需求，获取建议执行的技能清单。
- [`wizard`](skills/wizard/SKILL.md) (手动触发): 为只能由人工执行的步骤生成操作脚本。
- [`agent-docs`](skills/agent-docs/SKILL.md) (代理触发): 编写技能文档、`CLAUDE.md` 及其他代理专用文档。
- [`technical-writing`](skills/technical-writing/SKILL.md) (代理触发): 编写给人阅读的技术文档：先选定文档类型，再用简洁直白的句子。
- [`unslop`](skills/unslop/SKILL.md) (代理触发): 去除给人阅读的文本中常见的 AI 腔调。

</details>

## 开发

```bash
npm install && npm test   # 先执行技能一致性检查，再执行脚本测试
```

仅在运行工单 linter、状态命令和 `npm test` 时需要 Node.js 22.18+；若无此环境，各技能仍可直接读取文件运行。

## 更多信息

[CHANGELOG](CHANGELOG.md) · [CREDITS](CREDITS.md)
