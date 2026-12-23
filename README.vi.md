<div align="center">

<img src="resources/banner.png" alt="Skills for Standard Developer: làm rõ, lập kế hoạch, triển khai, chứng minh, đánh giá" width="100%">

<br>

[![Antigravity plugin](https://img.shields.io/badge/Antigravity-plugin-4285F4?logo=google&logoColor=white)](https://antigravity.google/docs/build-plugins/)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?logo=anthropic&logoColor=white)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-2.4.0-2F5BFF)](CHANGELOG.md)
[![Skills](https://img.shields.io/badge/skills-37-6A3DF0)](#kỹ-năng)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A522.18-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)

**Từ một thư mục trống, hoặc một ticket trong codebase lớn, đến một sản phẩm bàn giao có thể chứng minh.**

[Bắt đầu nhanh](#bắt-đầu-nhanh) · [Tổng quan](#tổng-quan) · [Tiếp tục ở phiên mới](#tiếp-tục-ở-phiên-mới) · [Danh mục kỹ năng](#kỹ-năng) · [Nhật ký thay đổi](CHANGELOG.md)

[English](README.md) · Tiếng Việt · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md)

</div>

---

## Tổng quan

`dev` là một plugin dành cho Antigravity và Claude Code gồm 37 kỹ năng (skill) nhỏ gọn: thống nhất nội dung cần xây dựng, chia nhỏ thành các ticket, triển khai từng phần kèm bằng chứng kiểm chứng, đánh giá (review) và lưu lại hồ sơ để phiên làm việc tiếp theo có thể tiếp nối ngay.

- **Chứng minh, không nói suông.** Một ticket chỉ hoàn thành khi một lệnh chạy trên code thực tế in ra `VERIFIED`, sau khi đã từng thấy nó thất bại trước đó.
- **Quy trình tương xứng với rủi ro.** Thay đổi một dòng chỉ chạy build hiện có; các thay đổi liên quan đến dữ liệu lưu trữ, caller bên ngoài và tiền bạc sẽ có test theo mức rủi ro và được review kỹ hơn.
- **Review độc lập.** Ticket rủi ro được review bởi 3 đến 5 subagent không tham gia viết code. Nếu không tạo được subagent, công việc dừng lại và chờ bạn quyết định.
- **Tiếp nối nhanh chóng.** Ghi chú, ticket và chỉ mục đặc tả (spec index) được lưu trong `.work/`; chỉ cần một lệnh để xem tiến độ công việc hiện tại.
- **Quyền tự chủ của bạn.** Chế độ `micromanagement` sẽ hỏi ý kiến và in ra các lệnh git để bạn tự chạy; chế độ `empowerment` tự quyết định, ghi lại từng lựa chọn dưới dạng `ASK:` và tự commit. Cả hai chế độ đều dừng lại trước khi xóa dữ liệu, chạy migration dùng chung, deploy hoặc gửi thông báo tới khách hàng.

## Bắt đầu nhanh

### Antigravity & Antigravity CLI (`agy`)

**Plugin gốc (khuyên dùng):**

```bash
agy plugin install https://github.com/nhhthong/skills
agy plugin list
```

Hoặc cài từ bản clone cục bộ:

```bash
git clone https://github.com/nhhthong/skills.git
agy plugin install ./skills
```

**Qua `skills` CLI:**

```bash
npx skills add nhhthong/skills -a antigravity      # dự án hiện tại (.agents/skills/)
npx skills add nhhthong/skills -a antigravity -g   # toàn cục (~/.gemini/antigravity/skills/)
```

**Thủ công / symlink:**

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

Để cập nhật, chạy lệnh dưới đây rồi khởi động lại Claude Code:

```bash
claude plugin marketplace update nhhthong-skills
claude plugin update dev@nhhthong-skills
```

### Trong dự án của bạn

Trong Antigravity / Antigravity CLI, gọi kỹ năng bằng `/<tên-kỹ-năng>` (ví dụ: `/setup-repo`). Trong Claude Code, thêm tiền tố `/dev:` (ví dụ: `/dev:setup-repo`):

```text
/setup-repo                      chạy một lần cho mỗi repo: lưu trữ, cách bàn giao, tracker, chế độ
/implement-ticket <nội dung>     đưa một ticket tới commit đã được xác minh
/ask-me <việc bạn muốn làm>      chưa rõ bắt đầu từ đâu? nhận danh sách kỹ năng cần chạy theo thứ tự
```

Ý tưởng hoặc spec mới: `setup-repo` → `clarify-grill-docs` → `plan-spec` → `plan-tickets` → `implement-ticket`. Quay lại sau khi tạm nghỉ: `session-progress`, sau đó `implement-ticket`.

## Tiếp tục ở phiên mới

```bash
node skills/session-progress/state.mts               # cấu hình, git, epic, ticket, điểm mở, lệnh tiếp theo
node skills/session-progress/state.mts --ticket T-4  # xem một ticket, các dòng yêu cầu và ghi chú ràng buộc
node skills/session-progress/state.mts --can-deliver T-4  # ticket đủ điều kiện giao chưa? exit 1 khi thiếu review, code đổi sau khi tự review hoặc subagent review, hoặc lệnh Proof chạy lại bị lỗi (--can-close bỏ qua so code cho ticket đã commit)
```

## Kỹ năng

Gọi bằng `/<name>` trong Antigravity hoặc `/dev:<name>` trong Claude Code. Các kỹ năng **bạn gõ** (you type) chỉ chạy khi được gọi; các kỹ năng **agent** có thể tự động kích hoạt khi phù hợp.

<details>
<summary>Tất cả 37 kỹ năng</summary>

**Setup (Thiết lập)**: chuẩn bị repo, môi trường máy và cách chạy thử ứng dụng

- [`setup-repo`](skills/setup-repo/SKILL.md) (bạn gõ): Chọn nơi lưu trữ, cách bàn giao, công cụ theo dõi issue và tài liệu domain.
- [`setup-need-install`](skills/setup-need-install/SKILL.md) (bạn gõ): Đề xuất các công cụ hỗ trợ nên cài thêm.
- [`setup-verify`](skills/setup-verify/SKILL.md) (bạn gõ): Tạo kỹ năng giúp chạy kiểm thử trên ứng dụng thực tế; `refresh` để cập nhật lại.

**Clarify (Làm rõ)**: thống nhất những gì cần xây dựng

- [`clarify-grill-docs`](skills/clarify-grill-docs/SKILL.md) (bạn gõ): Phỏng vấn cho đến khi thiết kế rõ ràng; ghi lại thuật ngữ và các quyết định.
- [`clarify-ask`](skills/clarify-ask/SKILL.md) (bạn gõ): Chuyển một câu hỏi thành bộ câu hỏi khảo sát gửi cho người khác.
- [`clarify-explain`](skills/clarify-explain/SKILL.md) (bạn gõ): Diễn đạt lại thông điệp khi người nghe chưa nắm được ý.
- [`clarify-grill`](skills/clarify-grill/SKILL.md) (agent): Phiên phỏng vấn gồm nhiều vòng câu hỏi kèm phương án gợi ý.
- [`clarify-domain`](skills/clarify-domain/SKILL.md) (agent): Kiểm tra chéo thuật ngữ, ghi nhận mỗi thuật ngữ và quyết định một lần duy nhất.

**Explore (Khám phá)**: trả lời câu hỏi trước khi bắt tay vào làm

- [`explore-decide`](skills/explore-decide/SKILL.md) (agent): Nghiên cứu một lựa chọn kỹ thuật và đề xuất một phương án tối ưu.
- [`explore-how`](skills/explore-how/SKILL.md) (agent): Giải thích cách một phần của codebase hoạt động.
- [`explore-research`](skills/explore-research/SKILL.md) (agent): Tìm kiếm thông tin có trích dẫn từ nguồn gốc.
- [`explore-prototype`](skills/explore-prototype/SKILL.md) (agent): Tạo bản thử nghiệm (prototype) dùng một lần cho câu hỏi thiết kế.
- [`explore-why`](skills/explore-why/SKILL.md) (agent): Giải thích vì sao code được tổ chức theo cách hiện tại, tách bạch phần đã biết và phần suy luận.

**Plan (Lập kế hoạch)**: từ tài liệu nguồn đến các ticket

- [`plan-spec`](skills/plan-spec/SKILL.md) (agent): Tạo chỉ mục spec hoặc spec đầy đủ; các điểm chưa chốt giữ nguyên trạng thái mở.
- [`plan-tickets`](skills/plan-tickets/SKILL.md) (agent): Chia epic và các ticket dạng tracer-bullet có kiểm tra lint; epic lớn được phác thảo theo hai cách.
- [`plan-ticket-change`](skills/plan-ticket-change/SKILL.md) (agent): Tách nhỏ, hủy hoặc mở lại một ticket.

**Implement (Triển khai)**: xây dựng

- [`implement-ticket`](skills/implement-ticket/SKILL.md) (agent): Hoàn thành một ticket đến khi có commit được in ra; hỗ trợ tiếp tục nếu gián đoạn.
- [`implement-spec`](skills/implement-spec/SKILL.md) (agent): Triển khai toàn bộ một spec với các subagent chạy song song.

**Test (Kiểm thử)**: bằng chứng tương xứng với quy mô thay đổi

- [`test-plan`](skills/test-plan/SKILL.md) (agent): Xác định mức bằng chứng tối thiểu cần có cho một ticket.
- [`test-tdd`](skills/test-tdd/SKILL.md) (agent): Thực hiện Red-Green theo từng lát cắt nhỏ.
- [`test-benchmark`](skills/test-benchmark/SKILL.md) (agent): Kiểm chứng kỹ số liệu hiệu năng trước khi báo cáo.

**Debug (Gỡ lỗi)**: tìm nguyên nhân gốc của lỗi khó

- [`debug-diagnose`](skills/debug-diagnose/SKILL.md) (agent): Vòng lặp tái hiện lỗi, đưa giả thuyết, sửa lỗi và ghi lại các lần thử.

**Review (Đánh giá)**: kiểm tra lại công việc

- [`review-code`](skills/review-code/SKILL.md) (agent): Đánh giá theo Standards và Spec, bổ sung Adversary cho ticket rủi ro và Impact khi thay đổi ảnh hưởng ra bên ngoài.
- [`review-impact`](skills/review-impact/SKILL.md) (agent): Kiểm tra xem thay đổi có làm hỏng phần nào ngoài diff không, chứng minh bằng cách chạy code.
- [`review-learn`](skills/review-learn/SKILL.md) (agent): Ghi chú bài học rút ra cho một ticket hoặc epic đã hoàn thành.
- [`review-pr`](skills/review-pr/SKILL.md) (agent): Tạo nội dung PR gồm tóm tắt trực quan, bằng chứng và rủi ro khi merge.

**Design (Thiết kế)**: module sâu, ranh giới sạch, kiểu dữ liệu trung thực

- [`design-improve`](skills/design-improve/SKILL.md) (bạn gõ): Tìm các module cần làm sâu hơn và hướng dẫn cải thiện từng bước.
- [`design-modules`](skills/design-modules/SKILL.md) (agent): Bộ từ vựng về deep modules và seams, kèm các dấu hiệu cảnh báo (red flags).
- [`design-types`](skills/design-types/SKILL.md) (agent): Kỷ luật về kiểu dữ liệu TypeScript; tự nạp khi làm việc với file `.ts`.

**Session (Phiên làm việc)**: trạng thái, bàn giao, tổng kết

- [`session-progress`](skills/session-progress/SKILL.md) (agent): Xem công việc đang ở đâu và bước tiếp theo là gì chỉ bằng một lệnh.
- [`session-handoff`](skills/session-handoff/SKILL.md) (agent): Tạo tài liệu để một agent khác có thể tiếp tục công việc.
- [`session-retro`](skills/session-retro/SKILL.md) (bạn gõ): Cải thiện môi trường làm việc của agent, ưu tiên xử lý vấn đề nghiêm trọng nhất trước.

**Other (Khác)**: điều hướng, bước thủ công, viết tài liệu cho agent

- [`ask-me`](skills/ask-me/SKILL.md) (bạn gõ): Mô tả điều bạn muốn làm, nhận danh sách kỹ năng cần chạy.
- [`wizard`](skills/wizard/SKILL.md) (bạn gõ): Kịch bản hướng dẫn các bước chỉ con người mới thực hiện được.
- [`agent-docs`](skills/agent-docs/SKILL.md) (agent): Viết skill, `CLAUDE.md` và các tài liệu cho agent.
- [`technical-writing`](skills/technical-writing/SKILL.md) (agent): Viết tài liệu cho người đọc: chọn đúng loại tài liệu, dùng câu văn ngắn gọn, rõ ràng.
- [`unslop`](skills/unslop/SKILL.md) (agent): Loại bỏ các dấu hiệu văn phong AI khỏi văn bản dành cho người đọc.

</details>

## Phát triển

```bash
npm install && npm test   # kiểm tra tính nhất quán của skill, sau đó chạy test cho các script
```

Node.js 22.18+ chỉ cần thiết cho công cụ kiểm tra lint ticket, lệnh xem trạng thái và `npm test`; nếu không có, các kỹ năng vẫn đọc file trực tiếp bình thường.

## Xem thêm

[CHANGELOG](CHANGELOG.md) · [CREDITS](CREDITS.md)
