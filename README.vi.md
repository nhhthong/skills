<div align="center">

<img src="resources/banner.png" alt="Skills for Standard Developer: làm rõ, phản chứng, lập kế hoạch, triển khai, chứng minh, đánh giá" width="100%">

<br>

[![Antigravity plugin](https://img.shields.io/badge/Antigravity-plugin-4285F4?logo=google&logoColor=white)](https://antigravity.google/docs/build-plugins/)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?logo=anthropic&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-3.0.0-2F5BFF)](CHANGELOG.md)
[![Skills](https://img.shields.io/badge/skills-32-6A3DF0)](#kỹ-năng)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A522.18-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)

**Từ một thư mục trống, hoặc một ticket trong codebase lớn, đến một sản phẩm bàn giao có thể chứng minh.**

[Bắt đầu nhanh](#bắt-đầu-nhanh) · [Tổng quan](#tổng-quan) · [Tiếp tục ở phiên mới](#tiếp-tục-ở-phiên-mới) · [Danh mục kỹ năng](#kỹ-năng) · [Nhật ký thay đổi](CHANGELOG.md)

[English](README.md) · Tiếng Việt · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

</div>

---

## Tổng quan

`dev` là plugin đa nền tảng cho Antigravity, Claude Code và Codex gồm **32 kỹ năng (skill)** nhỏ gọn: thống nhất nội dung cần xây dựng, phản chứng thực chứng các plan rủi ro cao, chia ticket, triển khai kèm bằng chứng, review độc lập và lưu hồ sơ để phiên sau tiếp nối ngay.

- **Chứng minh, không nói suông.** Một ticket chỉ hoàn thành khi lệnh chạy trên code thực tế in ra `VERIFIED`, sau khi từng thấy nó thất bại trước đó.
- **Quy trình tương xứng rủi ro.** Sửa một dòng chỉ chạy build hiện có; dữ liệu lưu trữ, caller ngoài, auth và tiền bạc có test theo rủi ro, phản chứng plan (`plan-challenge`) và review độc lập.
- **Review & Judge độc lập.** Ticket rủi ro được review bởi các subagent song song + một Judge subagent độc lập ghi `.work/reviews/<ID>.md`, khóa bằng git snapshot ref chống GC.
- **Tổ chức gọn theo lớp.** Mọi skill nhiều file dùng chuẩn `playbooks/`, `references/`, `scripts/` với `SKILL.md` mỏng và bảng dịch đa nền tảng tại [`docs/harness/`](docs/harness/antigravity.md).
- **Quyền tự chủ của bạn.** `micromanagement` hỏi và in lệnh git; `empowerment` tự quyết, ghi `ASK:` và tự commit. Cả hai đều dừng trước khi xóa dữ liệu, migration dùng chung, deploy, push nhánh bảo vệ và gửi tin cho khách hàng.

## Bắt đầu nhanh

### Antigravity & Antigravity CLI (`agy`)

```bash
agy plugin install https://github.com/nhhthong/skills
agy plugin list
```

### Claude Code

```bash
claude plugin marketplace add nhhthong/skills
claude plugin install dev@nhhthong-skills
```

### Trong dự án của bạn

Gọi bằng `/<name>` trong Antigravity, `/dev:<name>` trong Claude Code, hoặc `$<name>` trong Codex (xem [`docs/harness/`](docs/harness/antigravity.md)):

```text
/setup-repo                      chạy một lần cho mỗi repo: lưu trữ, cách bàn giao, tracker, chế độ
/implement-ticket <nội dung>     đưa một ticket tới commit đã được xác minh
/ask-me <việc bạn muốn làm>      chưa rõ bắt đầu từ đâu? kiểm tra repo và nhận danh sách kỹ năng cần chạy
```

Ý tưởng mới: `setup-repo` → `clarify-grill` → `plan-spec` → `plan-challenge` → `plan-tickets` → `implement-ticket`. Quay lại sau khi nghỉ: `session-progress`, rồi `implement-ticket`.

## Tiếp tục ở phiên mới

```bash
node skills/session-progress/scripts/state.mts                    # cấu hình, git, epic, ticket, điểm mở, lệnh tiếp theo
node skills/session-progress/scripts/state.mts --ticket T-4       # tóm tắt một ticket, yêu cầu và ghi chú ràng buộc
node skills/session-progress/scripts/state.mts --next T-4         # kiểm bước đã xong và in playbook + đầu ra bước hiện tại
node skills/session-progress/scripts/state.mts --review-plan T-4  # ghim snapshot ref, tính trục review và đường dẫn prompt
node skills/session-progress/scripts/state.mts --can-deliver T-4  # cổng giao hàng: review, snapshot, flowGaps và chạy lại Proof
```

## Kỹ năng

**Bạn gõ** (you type) chỉ chạy khi được gọi; **agent** có thể tự động kích hoạt khi phù hợp.

<details>
<summary>Tất cả 32 kỹ năng</summary>

**Setup (Thiết lập)**: chuẩn bị repo, công cụ máy và harness kiểm thử

- [`setup-repo`](skills/setup-repo/SKILL.md) (bạn gõ): Chọn nơi lưu trữ, cách bàn giao, issue tracker, model và tài liệu domain.
- [`setup-tools`](skills/setup-tools/SKILL.md) (bạn gõ): Kiểm tra công cụ đã cài và đề xuất công cụ nên thêm.
- [`setup-verify`](skills/setup-verify/SKILL.md) (bạn gõ): Tạo skill kiểm thử ứng dụng thật hoặc kiểm chứng hình thức; `refresh` để cập nhật.

**Clarify (Làm rõ)**: thống nhất những gì cần xây dựng

- [`clarify-grill`](skills/clarify-grill/SKILL.md) (agent): Phỏng vấn thiết kế kèm playbook `reframe`/`sharpen` và ghi glossary/ADR.
- [`clarify-domain`](skills/clarify-domain/SKILL.md) (agent): Kiểm tra chéo thuật ngữ, ghi nhận mỗi thuật ngữ và quyết định một lần.
- [`clarify-ask`](skills/clarify-ask/SKILL.md) (bạn gõ): Chuyển câu hỏi chưa chốt thành bảng khảo sát gửi cho người khác.

**Explore (Khám phá)**: trả lời câu hỏi trước khi làm

- [`explore-decide`](skills/explore-decide/SKILL.md) (agent): Nghiên cứu lựa chọn kỹ thuật hoặc tài liệu nguồn gốc và đề xuất một phương án.
- [`explore-how`](skills/explore-how/SKILL.md) (agent): Giải thích cách một phần codebase hoạt động.
- [`explore-why`](skills/explore-why/SKILL.md) (agent): Giải thích vì sao code có hình dạng hiện tại, tách bạch sự thật và suy luận.
- [`explore-prototype`](skills/explore-prototype/SKILL.md) (bạn gõ): Tạo bản thử nghiệm logic, UI hoặc CLI spike dùng một lần.

**Plan (Lập kế hoạch)**: từ tài liệu nguồn tới ticket đã kiểm chứng

- [`plan-spec`](skills/plan-spec/SKILL.md) (bạn gõ): Tạo hoặc cập nhật chỉ mục spec / spec đầy đủ; giữ nguyên điểm mở.
- [`plan-challenge`](skills/plan-challenge/SKILL.md) (bạn gõ): Phản chứng thực chứng để phát hiện điểm gãy của plan rủi ro cao trước khi code.
- [`plan-tickets`](skills/plan-tickets/SKILL.md) (agent): Cắt epic, chia ticket tracer-bullet hoặc tách/hủy/mở lại ticket có kiểm tra lint.

**Implement (Triển khai)**: xây dựng

- [`implement-ticket`](skills/implement-ticket/SKILL.md) (agent): Đưa một ticket tới bàn giao đã xác minh; hỗ trợ tiếp nối.
- [`implement-epic`](skills/implement-epic/SKILL.md) (bạn gõ): Triển khai cả epic, spec hoặc `all` bằng worktree song song hoặc subagent tuần tự.

**Test & Perf (Kiểm thử & Hiệu năng)**: bằng chứng vừa đủ và tối ưu

- [`test-plan`](skills/test-plan/SKILL.md) (agent): Chọn mức bằng chứng tối thiểu theo tầng rủi ro.
- [`test-tdd`](skills/test-tdd/SKILL.md) (agent): Thực hiện Red-Green theo lát cắt dọc tại seams.
- [`test-benchmark`](skills/test-benchmark/SKILL.md) (bạn gõ): Thẩm định số liệu hiệu năng trước khi báo cáo.
- [`perf-hillclimb`](skills/perf-hillclimb/SKILL.md) (bạn gõ): Vòng lặp tối ưu chỉ số với harness khóa cứng và kỷ luật keep/revert.

**Debug (Gỡ lỗi)**: tìm nguyên nhân gốc của lỗi khó

- [`debug-diagnose`](skills/debug-diagnose/SKILL.md) (agent): Vòng lặp tái hiện lỗi đỏ, khám nghiệm tiến trình sống và phân tích trace bằng SQLite.

**Review (Đánh giá)**: kiểm chứng độc lập và mô tả PR

- [`review-code`](skills/review-code/SKILL.md) (agent): Review song song đa trục (Standards, Spec, Impact, Adversary + Security) với Judge độc lập.
- [`review-pr`](skills/review-pr/SKILL.md) (agent): Tạo nội dung PR gồm tóm tắt trực quan, bằng chứng thật, lỗi giữ lại và rủi ro merge.

**Design (Thiết kế)**: module sâu, ranh giới sạch, kiểu dữ liệu trung thực

- [`design-deepen`](skills/design-deepen/SKILL.md) (bạn gõ): Kiểm toán codebase tìm cơ hội làm sâu module và dẫn giải cải thiện.
- [`design-modules`](skills/design-modules/SKILL.md) (bạn gõ): Bộ từ vựng, red flags và mẫu design-it-twice cho deep modules và seams.
- [`design-types`](skills/design-types/SKILL.md) (agent): Kỷ luật kiểu dữ liệu TypeScript; tự nạp trên file `.ts`/`.tsx`.

**Session (Phiên làm việc)**: tiến độ, bàn giao, hồi tưởng, tổng kết

- [`session-progress`](skills/session-progress/SKILL.md) (bạn gõ): Báo cáo tiến độ từ `state.mts`, tạo tài liệu bàn giao hoặc chạy `recall`.
- [`session-retro`](skills/session-retro/SKILL.md) (bạn gõ): Củng cố môi trường làm việc của agent bằng sửa cấu trúc, ratchet và bảng rule tự tỉa.

**Docs & Utils (Tài liệu & Tiện ích)**: viết tài liệu, hướng dẫn, điều hướng, bước thủ công

- [`technical-writing`](skills/technical-writing/SKILL.md) (agent): Viết tài liệu rõ ràng kèm bước lọc văn phong AI.
- [`docs-walkthrough`](skills/docs-walkthrough/SKILL.md) (bạn gõ): Viết tài liệu walkthrough có trích dẫn và sơ đồ Mermaid cho ticket/epic đã xong.
- [`agent-docs`](skills/agent-docs/SKILL.md) (bạn gõ): Viết và đánh giá skill, `AGENTS.md`, `CLAUDE.md` (kèm quy trình A/B mù đôi).
- [`wizard`](skills/wizard/SKILL.md) (bạn gõ): Tạo script Node tương tác hướng dẫn các bước chỉ con người làm được.
- [`ask-me`](skills/ask-me/SKILL.md) (bạn gõ): Bộ điều hướng chẩn đoán trạng thái repo và gợi ý thứ tự kỹ năng cần chạy.

</details>

## Phát triển

```bash
npm install && npm test   # kiểm tra tính nhất quán của skill và chạy toàn bộ test script + red-team
```

## Xem thêm

[CHANGELOG](CHANGELOG.md) · [CREDITS](CREDITS.md) · [Harness Adapters](docs/harness/antigravity.md)
