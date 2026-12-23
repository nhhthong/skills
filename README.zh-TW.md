<div align="center">

<img src="resources/banner.png" alt="Skills for Standard Developer: 釐清、規劃、實作、驗證、審查" width="100%">

<br>

[![Antigravity plugin](https://img.shields.io/badge/Antigravity-plugin-4285F4?logo=google&logoColor=white)](https://antigravity.google/docs/build-plugins/)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?logo=anthropic&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-2.5.0-2F5BFF)](CHANGELOG.md)
[![Skills](https://img.shields.io/badge/skills-37-6A3DF0)](#技能列表)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A522.18-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)

**從一個空資料夾，或大型程式碼庫中的一張工單（ticket），到可驗證的交付成果。**

[快速開始](#快速開始) · [總覽](#總覽) · [在新對話中繼續](#在新對話中繼續) · [技能列表](#技能列表) · [更新日誌](CHANGELOG.md)

[English](README.md) · [Tiếng Việt](README.vi.md) · 繁體中文 · [简体中文](README.zh-CN.md)

</div>

---

## 總覽

`dev` 是一個適用於 Antigravity 與 Claude Code 的外掛，內含 37 個精簡技能（skill）：對齊需求與設計、拆分為工單、依驗證證據實作、進行審查（review），並留下可供下一次對話無縫接手的紀錄。

- **以證據說話，而非口頭宣稱。** 只有在先前見過失敗後，對真實程式碼執行指令並輸出 `VERIFIED` 時，一張工單才算完成。
- **依風險調整流程。** 單行修改只需執行現有建置；涉及儲存資料、外部呼叫端或金流時，則依風險撰寫測試並進行更深入的審查。
- **獨立審查。** 高風險工單由 3 至 5 個未參與撰寫程式的子代理審查。若子代理無法啟動，工作會停止並等待你決定。
- **低成本接續工作。** 筆記、工單與規格索引（spec index）皆保存在 `.work/` 目錄下；執行一個指令即可掌握目前進度。
- **由你決定自主程度。** `micromanagement` 模式會先詢問你並印出 git 指令讓你執行；`empowerment` 模式則由代理自行決策、以 `ASK:` 記錄每個選擇並自動 commit。兩種模式在刪除資料、執行共用 migration、部署或向客戶發送訊息前都會停下來確認。

## 快速開始

### Antigravity 與 Antigravity CLI (`agy`)

**原生外掛（推薦）：**

```bash
agy plugin install https://github.com/nhhthong/skills
agy plugin list
```

或從本地端 clone 安裝：

```bash
git clone https://github.com/nhhthong/skills.git
agy plugin install ./skills
```

**透過 `skills` CLI：**

```bash
npx skills add nhhthong/skills -a antigravity      # 目前專案 (.agents/skills/)
npx skills add nhhthong/skills -a antigravity -g   # 全域 (~/.gemini/antigravity/skills/)
```

**手動安裝 / 符號連結（symlink）：**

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

更新外掛（完成後重新啟動 Claude Code）：

```bash
claude plugin marketplace update nhhthong-skills
claude plugin update dev@nhhthong-skills
```

### 在你的專案中使用

在 Antigravity / Antigravity CLI 中，使用 `/<skill-name>` 呼叫技能（例如 `/setup-repo`）。在 Claude Code 中，請加上前綴 `/dev:`（例如 `/dev:setup-repo`）：

```text
/setup-repo                      每個儲存庫執行一次：設定儲存位置、交付方式、追蹤工具與模式
/implement-ticket <工單內容>      將單一工單推進至已驗證的 commit
/ask-me <你想做的事情>            不確定該用哪個？取得依序執行的技能清單
```

全新想法或規格：`setup-repo` → `clarify-grill-docs` → `plan-spec` → `plan-tickets` → `implement-ticket`。休息後回到專案：`session-progress`，接著 `implement-ticket`。

## 在新對話中繼續

```bash
node skills/session-progress/state.mts               # 顯示設定、git 狀態、epic、工單、未決事項與下一步指令
node skills/session-progress/state.mts --ticket T-4  # 查看單一工單、對應需求條目與相關約束筆記
node skills/session-progress/state.mts --can-deliver T-4  # 該工單能否交付？缺少審查、自審或子代理審查後程式碼有變動、或重新執行 Proof 指令失敗時以 1 結束（已提交的工單用 --can-close，不比對程式碼）
```

## 技能列表

在 Antigravity 中使用 `/<name>` 呼叫，或在 Claude Code 中使用 `/dev:<name>`。**手動觸發（you type）** 技能僅在你明確呼叫時執行；**代理觸發（agent）** 技能亦可在適當時機自動啟動。

<details>
<summary>全部 37 個技能</summary>

**Setup（環境設定）**：準備儲存庫、本機環境與驅動應用程式的方式

- [`setup-repo`](skills/setup-repo/SKILL.md) (手動觸發): 選擇儲存位置、交付方式、issue 追蹤工具與領域文件。
- [`setup-need-install`](skills/setup-need-install/SKILL.md) (手動觸發): 推薦需要額外安裝的輔助工具。
- [`setup-verify`](skills/setup-verify/SKILL.md) (手動觸發): 產生可驅動真實應用程式的驗證技能；使用 `refresh` 可更新。

**Clarify（需求釐清）**：對齊要建置的內容

- [`clarify-grill-docs`](skills/clarify-grill-docs/SKILL.md) (手動觸發): 透過訪談直到設計穩定；記錄專有名詞與決策。
- [`clarify-ask`](skills/clarify-ask/SKILL.md) (手動觸發): 將一個問題整理成給他人的提問清單。
- [`clarify-explain`](skills/clarify-explain/SKILL.md) (手動觸發): 當對方沒理解時，重新組織並傳達訊息。
- [`clarify-grill`](skills/clarify-grill/SKILL.md) (代理觸發): 多輪提問訪談，每題皆附帶推薦答案。
- [`clarify-domain`](skills/clarify-domain/SKILL.md) (代理觸發): 檢驗領域術語，確保每個術語與決策只記錄一次。

**Explore（探索研究）**：動手實作前先釐清問題

- [`explore-decide`](skills/explore-decide/SKILL.md) (代理觸發): 研究技術選型並推薦單一最佳方案。
- [`explore-how`](skills/explore-how/SKILL.md) (代理觸發): 解釋程式碼中某個模組的運作方式。
- [`explore-research`](skills/explore-research/SKILL.md) (代理觸發): 從一手資料來源整理附有出處的研究結果。
- [`explore-prototype`](skills/explore-prototype/SKILL.md) (代理觸發): 為驗證設計問題建立一次性原型（prototype）。
- [`explore-why`](skills/explore-why/SKILL.md) (代理觸發): 說明程式碼為何如此設計，嚴格區分「已知事實」與「推論」。

**Plan（規劃拆解）**：從需求來源拆解為工單

- [`plan-spec`](skills/plan-spec/SKILL.md) (代理觸發): 建立規格索引或完整規格；未確定事項保持開放狀態。
- [`plan-tickets`](skills/plan-tickets/SKILL.md) (代理觸發): 產出經 lint 檢查的 epic 與 tracer-bullet 工單；大型 epic 會以兩種方式草擬比較。
- [`plan-ticket-change`](skills/plan-ticket-change/SKILL.md) (代理觸發): 拆分、取消或重新開啟工單。

**Implement（實作開發）**：開始建置

- [`implement-ticket`](skills/implement-ticket/SKILL.md) (代理觸發): 完成單一工單並輸出 commit；支援中斷後接續。
- [`implement-spec`](skills/implement-spec/SKILL.md) (代理觸發): 運用平行子代理（subagents）實作整份規格。

**Test（測試驗證）**：與變更規模相稱的驗證證據

- [`test-plan`](skills/test-plan/SKILL.md) (代理觸發): 規劃工單所需的最小驗證證據。
- [`test-tdd`](skills/test-tdd/SKILL.md) (代理觸發): 紅綠燈循環（Red-Green），一次推進一個切片。
- [`test-benchmark`](skills/test-benchmark/SKILL.md) (代理觸發): 在回報效能數據前先嚴格驗證數據可靠性。

**Debug（除錯診斷）**：找出棘手錯誤的根本原因

- [`debug-diagnose`](skills/debug-diagnose/SKILL.md) (代理觸發): 重現錯誤迴圈、提出假說、修復並記錄每次嘗試。

**Review（審查檢視）**：檢查產出品質

- [`review-code`](skills/review-code/SKILL.md) (代理觸發): 依 Standards 與 Spec 審查；高風險工單額外執行 Adversary；變更影響到外部時，再執行 Impact。
- [`review-impact`](skills/review-impact/SKILL.md) (代理觸發): 透過實際執行程式碼，驗證變更是否影響 diff 以外的功能。
- [`review-learn`](skills/review-learn/SKILL.md) (代理觸發): 為已完成的工單或 epic 整理學習筆記。
- [`review-pr`](skills/review-pr/SKILL.md) (代理觸發): 產生 PR 說明：視覺化摘要、驗證證據與合併風險。

**Design（架構設計）**：深層模組、清晰邊界、誠實型別

- [`design-improve`](skills/design-improve/SKILL.md) (手動觸發): 找出需要深化的模組並逐步引導重構。
- [`design-modules`](skills/design-modules/SKILL.md) (代理觸發): 深層模組（deep modules）與接縫（seams）的詞彙表與危險訊號。
- [`design-types`](skills/design-types/SKILL.md) (代理觸發): TypeScript 型別紀律；處理 `.ts` 檔案時自動載入。

**Session（對話與交接）**：進度狀態、交接文件、回顧改進

- [`session-progress`](skills/session-progress/SKILL.md) (代理觸發): 用單一指令查看目前進度與下一步行動。
- [`session-handoff`](skills/session-handoff/SKILL.md) (代理觸發): 產出可供其他代理接手工作的交接文件。
- [`session-retro`](skills/session-retro/SKILL.md) (手動觸發): 改善代理的工作環境，優先處理最嚴重的問題。

**Other（其他）**：導覽、人工步驟、為代理撰寫文件

- [`ask-me`](skills/ask-me/SKILL.md) (手動觸發): 說出你的需求，取得建議執行的技能清單。
- [`wizard`](skills/wizard/SKILL.md) (手動觸發): 為只能由人工執行的步驟產生操作腳本。
- [`agent-docs`](skills/agent-docs/SKILL.md) (代理觸發): 撰寫技能文件、`CLAUDE.md` 及其他代理專用文件。
- [`technical-writing`](skills/technical-writing/SKILL.md) (代理觸發): 撰寫給人閱讀的技術文件：先選定文件類型，再用簡潔直白的句子。
- [`unslop`](skills/unslop/SKILL.md) (代理觸發): 移除給人閱讀的文本中常見的 AI 腔調。

</details>

## 開發

```bash
npm install && npm test   # 先執行技能一致性檢查，再執行腳本測試
```

僅在執行工單 linter、狀態指令與 `npm test` 時需要 Node.js 22.18+；若無此環境，各技能仍可直接讀取檔案運作。

## 更多資訊

[CHANGELOG](CHANGELOG.md) · [CREDITS](CREDITS.md)
