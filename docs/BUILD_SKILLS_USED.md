# Skill đã đọc khi build G01

Nguồn: `abagames/agentic-gamedev-skills` (MIT), clone `--depth 1` ra **ngoài** repo, chỉ đọc 5 file theo đặc tả G01 §6. Không cài plugin, không chép code. Không dùng skill retro/arcade/Godot. Chỗ nào skill xung đột với đặc tả → theo đặc tả.

| Skill | Đường dẫn |
|---|---|
| designing-mini-games | `.agents/skills/designing-mini-games/SKILL.md` |
| stress-testing-game-concepts | `.agents/skills/stress-testing-game-concepts/SKILL.md` |
| implementing-gameplay-invariants | `.agents/skills/implementing-gameplay-invariants/SKILL.md` |
| smoke-testing-web-games | `.agents/skills/smoke-testing-web-games/SKILL.md` |
| auditing-game-screen-readability | `.agents/skills/auditing-game-screen-readability/SKILL.md` |

## designing-mini-games

- Trải nghiệm cốt lõi một câu: *"Đọc kỹ yêu cầu, lục từng đồ vật trong phòng, gạch đúng và đủ những cụm chữ làm bằng chứng."*
- Chốt thao tác trước: chỉ **một cử chỉ là chạm** (chạm từ để gạch từ khóa, chạm đồ vật để mở trang, chạm cụm chữ để gạch/bỏ gạch). Không kéo-thả, không giữ.
- "Chiến lược đơn điệu phải thua": bấm hết mọi cụm → bị tính thừa (`gan_dat`), không bấm gì → `bo_qua`. Điều này do lõi chấm và luật "bắt buộc có mảnh nhiễu" của `kiemTraBo` bảo đảm; giao diện không thêm điểm theo số lần bấm.
- Phần nói về độ khó tăng dần, game-over do nguy hiểm, một nút: không áp dụng (G01 không có thời gian hay thua cuộc).

## stress-testing-game-concepts

- Thử các chính sách đơn giản với luật G01: *bấm hết* → luôn có thừa nên không bao giờ `dat` (nhờ luật mảnh nhiễu); *không bấm* → `bo_qua`; *bấm mọi chữ vì mảnh lộ ra* → chặn bằng việc mảnh **trông như chữ thường** (đặc tả §3 bước 4, `doc-van-ban.js`).
- Rủi ro còn `unknown`: con có đoán được chỗ bấm qua con trỏ/hiệu ứng chạm không — đã tắt highlight chạm mặc định của trình duyệt trên mảnh; cần con chơi thật để xác nhận (ghi ở TEST_REPORT).

## implementing-gameplay-invariants

- Viết các bất biến thành điều kiện kiểm được: (1) một mảnh chỉ vào Hồ sơ **một lần** (lưu bằng `Set`); (2) làm lại **đúng một lần** mỗi nhiệm vụ, lần hai luôn hiện phản hồi; (3) gợi ý làm lại chỉ có **số lượng** (`goiYLamLai`), không lộ id/mảnh; (4) PERFECT chỉ khi mọi nhiệm vụ `dat` ở lần nộp đầu.
- "Readout": mỗi luật đổi quyết định của con đều có chỉ báo luôn hiện — số manh mối trên thanh Hồ sơ, dấu ✓ trên đồ vật đã xem, nhãn "Còn 1 lần sửa".

## smoke-testing-web-games

- Kiểm tra bằng trình duyệt thật qua server HTTP (`npm run chay`), vì game dùng ES module và `fetch`: tải trang → để yên → chạm; lỗi console là FAIL.
- Ghi rõ giới hạn: PASS chỉ nghĩa là không lỗi runtime, không chứng minh chấm đúng — phần chấm đã có test lõi và kịch bản chơi tay trong `docs/TEST_REPORT.md`.

## auditing-game-screen-readability

- Liệt kê "khoảnh khắc" cần chụp: thẻ nhiệm vụ, đề đang gạch từ khóa, căn phòng, trang có mảnh đã gạch + Hồ sơ mở, gợi ý làm lại, phản hồi, tổng kết, màn báo lỗi JSON.
- Kiểm bằng mắt ở 375px (nhãn `inspected`, không phải `checked` vì không xuất manifest hình chữ nhật): chữ ≥ 17px, vùng chạm ≥ 44px, không cuộn ngang, thanh Hồ sơ không che chữ cuối trang (thêm `padding-bottom`).
- Mỗi biểu tượng có lý do tồn tại: ✓ = đã xem đồ vật, ✅/🟡/❌/🔍 = 4 loại phản hồi; mỗi biểu tượng luôn đi kèm chữ.
