# Báo cáo kiểm thử — G01 Truy Tìm Bằng Chứng (bản web)

**Nhánh:** `feat/g01` · **Ngày:** 07/12/2026 · **Máy thử:** Windows 10, Node 20.11.1, Chrome (Playwright `playwright-core`, cài **ngoài** repo).

## Cách thử

- **Không có điện thoại thật** trong lần thử này. Thay bằng Chrome headless giả lập điện thoại: khung 375×812, `isMobile`, `hasTouch`, chạm bằng lệnh click của Playwright. Ảnh chụp ở `deviceScaleFactor: 2`.
- Kịch bản 1 (bước 2–4) tự động chơi hết bộ mẫu (`?nhap=1`) qua `npm run chay`. Kịch bản 2 (bước 5) chạy trên bản **giống GitHub Pages**: thư mục `site/` do `tools/dung-site.js` dựng, phục vụ dưới đường dẫn con `/Kingdom-of-Literature/`, **không có** `/api/bo`. Cả hai theo dõi mọi lỗi console, lỗi trang và phản hồi HTTP ≥ 400. Hai kịch bản nằm ngoài repo (cần `playwright-core`, không được thêm vào `package.json`). Đại vương hay Claude cần thì hạ thần gửi.
- Lõi chấm và bộ chuyển Word có test `node:test` (`npm test`).

## Kết quả lệnh

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `npm run kiem-tra` | PASS | `Hợp lệ: 1 file.` |
| `node --test tests/` | PASS — 33/33 | 23 test lõi có sẵn + 10 test `word-sang-json` |
| `npm test` | **FAIL trên máy này** | Node 20 trên Windows không mở rộng mẫu `"tests/*.test.js"` (Node ≥ 21 mới hiểu glob) → `Could not find …\tests\*.test.js`. Lỗi có từ trước nhánh này; hạ thần **không sửa** `package.json` phần `test` vì không chắc cách sửa nào chạy được trên mọi bản Node. Chạy `node --test tests/` là tương đương. Xem mục "Lỗi còn tồn tại". |
| Kịch bản 1 — vòng chơi, 375px | PASS — 67/67 | Lỗi HTTP duy nhất là 404 của tệp tranh cố ý đặt sai tên (ca "đổi tranh"). |
| Kịch bản 2 — Nạp bài, offline, cập nhật (bản giống Pages) | PASS — 36/36 | Không lỗi console/HTTP nào. |
| `node tools/dung-site.js` | PASS | `site/` chỉ có `content/_mau/`; danh sách cache của `sw.js` khớp file thật. |
| `node tools/word-sang-json.js mau-dung.docx` | PASS | `.docx` tự tạo từ ví dụ trong `MAU_NHAP_LIEU.md` (ngoài repo) → ghi `content/g01/g01-ktt-bai1.json`, `kiem-tra` hợp lệ; 2 dòng ghi chú cuối → cảnh báo. File thử đã xóa. |
| `node tools/word-sang-json.js mau-loi.docx` | PASS | Báo 3 lỗi tiếng Việt kèm "Nhiệm vụ 1", không ghi file, mã thoát 1. |

## Ca kiểm thử (bước 4)

| # | Ca | Cách thử | Kết quả |
|---|---|---|---|
| 1 | Khởi động, trang chính, chỉ G01 mở | mở `/` | PASS |
| 2 | Không `?nhap=1` thì không thấy bộ mẫu | mở `/g01/` | PASS — hiện "Chưa có bộ bài nào" + hướng dẫn |
| 3 | Nhận nhiệm vụ: thẻ thám tử + lời thoại cố định | `?nhap=1` → Chơi | PASS |
| 4 | Gạch / bỏ gạch từ khóa trong đề | chạm 5 từ, bỏ 1, gạch thêm "Tìm" | PASS — không chặn khi gạch sai |
| 5 | Căn phòng: 3 đồ vật ↔ 3 `trang` | Bắt đầu điều tra | PASS |
| 6 | Đồ vật mở đúng một trang | chạm "Con đường" | PASS — chỉ đoạn 0 |
| 7 | Mảnh không tô sẵn, trông như chữ thường | ảnh 2 | PASS (`inspected`) |
| 8 | Gạch / bỏ gạch / gạch lại, không thu trùng | 3 lần chạm cùng mảnh | PASS — Hồ sơ đếm đúng |
| 9 | Đồ vật đã xem có ✓ | về căn phòng | PASS |
| 10 | Hồ sơ mở xem, bỏ manh mối | nút "Bỏ" | PASS |
| 11 | Xem toàn văn, giữ dấu gạch | nút "Xem toàn văn" | PASS — đủ 3 đoạn, 2 mảnh vẫn đỏ |
| 12 | **Thừa + thiếu** lần đầu → gợi ý làm lại, không lộ đáp án | chọn m1, m2, m3 | PASS — "còn thiếu 1", "1 chi tiết chưa trả lời đúng" |
| 13 | Làm lại **một lần** → **đạt** | bỏ m2, thêm m4 | PASS |
| 14 | Phản hồi: ✅ kèm lý do, từ khóa trúng, từ thừa, giải thích chung | màn phản hồi | PASS |
| 15 | Không có `trang` → vào thẳng toàn văn | nhiệm vụ 2 | PASS |
| 16 | **Bỏ qua**: nộp rỗng → hỏi xác nhận → bỏ qua | nộp rỗng, "Xem kết quả luôn" | PASS — 🔍 bỏ sót 2 mảnh kèm lý do |
| 17 | Tổng kết theo 3 kỹ năng, gợi ý "hay bỏ sót" | hết bộ | PASS |
| 18 | Chơi lại | nút "Chơi lại" | PASS |
| 19 | **Đúng** ngay lần đầu → không qua màn gợi ý | m1, m3, m4 | PASS |
| 20 | **Chấp nhận** hiện 🟡, vẫn đạt | nhiệm vụ 2: m2, m3, m4 | PASS |
| 21 | PERFECT khi mọi nhiệm vụ đạt lần đầu | lượt 2 | PASS |
| 22 | **Sai** (chỉ chọn nhiễu) → chưa đạt sau lần sửa; không cho sửa lần 2 | m2, m6 | PASS — ❌ kèm lý do |
| 23 | Thoát giữa chừng → "Chơi tiếp", còn sau khi tải lại trang | nút ← | PASS |
| 24 | Lịch sử lượt (`localStorage` `nguvan_g01`) lưu từng lần nộp, không ghi đè | đếm bản ghi | PASS — 7 bản ghi |
| 25 | JSON hỏng → khung lỗi dễ hiểu, không trắng trang | chặn mạng, trả file hỏng | PASS (ảnh: không đưa vào repo) |
| 26 | JSON sai lược đồ → danh sách lỗi của `kiemTraBo` | chặn mạng, trả bộ thiếu đáp án | PASS |
| 27 | Đổi tranh phòng trong `theme.js` sang tệp **không có** | `anh: 'khong-co.webp'` | PASS — tự về nền CSS, vẫn chơi |
| 28 | Đổi tranh phòng sang **tệp khác** có thật | `anh: 'tham-tu.webp'` | PASS — vẫn chơi |
| 29 | Chữ ≥ 17px trên mọi màn chụp | đo `getComputedStyle` | PASS |
| 30 | Vùng chạm ≥ 44px (nút, đồ vật, thẻ game) | đo kích thước | PASS |
| 31 | Không cuộn ngang ở 375px | `scrollWidth ≤ 375` | PASS (5 màn) |
| 32 | Không lỗi console | theo dõi suốt kịch bản | PASS |

Ca 25–28 dùng chặn mạng của Playwright (thay nội dung file khi tải) thay vì sửa file thật, để không đụng `content/_mau/` và `theme.js`. Từ bước 5 có service worker trả file từ cache, nên các ca này chạy với service worker **tắt**, và kịch bản kiểm tra là file đã bị thay thật. Ca 27: khung tranh về nền CSS; ca 28: tranh hiện ra.

## Ca kiểm thử (bước 5 — PWA, Nạp bài)

| # | Ca | Kết quả |
|---|---|---|
| 33 | Service worker cài và điều khiển trang; manifest đúng tên | PASS |
| 34 | Máy mới: "Chưa có bài nào trên máy này" | PASS |
| 35 | Nạp `.docx` đúng (tự tạo từ ví dụ `MAU_NHAP_LIEU.md`, ngoài repo) → lưu, nhãn "Nháp"; 2 dòng ghi chú cuối → cảnh báo, không phải lỗi | PASS |
| 36 | Nạp lại cùng `Mã bộ` → hỏi ghi đè; "Giữ bản cũ" không đổi; "Ghi đè" vẫn còn 1 bộ | PASS |
| 37 | Nạp `.docx` lỗi → 3 lỗi tiếng Việt kèm "Nhiệm vụ 1", **không lưu** | PASS |
| 38 | `.json` hỏng / `.json` sai lược đồ / đuôi `.txt` → lỗi rõ, không lưu | PASS |
| 39 | Nạp `.json` hợp lệ | PASS |
| 40 | G01 không `?nhap=1`: hiện bộ trên máy, không có bộ mẫu từ site | PASS |
| 41 | G01 có `?nhap=1`: thêm bộ mẫu qua `content/_mau/danh-sach.json` (Pages không có `/api/bo`) | PASS |
| 42 | **Tắt mạng**: mở trang chính, G01, chơi hết bộ trên máy, tổng kết | PASS |
| 43 | Tắt mạng + `?nhap=1`: bộ mẫu đã mở trước đó vẫn có | PASS |
| 44 | Tắt mạng: nạp `.docx` (bộ đọc Word lấy từ cache) | PASS |
| 45 | Xóa bộ → mất khỏi danh sách và khỏi G01 | PASS |
| 46 | Đổi `PHIEN_BAN` trong `sw.js` → hiện "Có bản mới"; bấm "Cập nhật" → tải lại, bản mới chạy, cache cũ bị xóa | PASS |

## Ảnh chụp (375px, điện thoại giả lập)

| Nhận nhiệm vụ, gạch từ khóa | Điều tra + Hồ sơ mở | Phản hồi |
|---|---|---|
| ![](img/g01-1-nhiem-vu.png) | ![](img/g01-2-dieu-tra-ho-so.png) | ![](img/g01-3-phan-hoi.png) |

| Nạp bài thành công | Nạp file lỗi |
|---|---|
| ![](img/g01-4-nap-bai.png) | ![](img/g01-5-nap-loi.png) |

## Chưa test

- **Điện thoại thật** (cảm giác chạm, bàn phím ảo, Safari iOS). Mới chỉ giả lập trong Chrome. Chưa thử "Thêm vào màn hình chính" và chọn file `.docx` từ Zalo/Files trên điện thoại.
- `.docx` do Word thật soạn: mới thử `.docx` tối giản tự tạo (mỗi dòng một đoạn). Word thật có thể có bảng, danh sách đánh số, ngắt dòng mềm (Shift+Enter) — chưa thử.
- Workflow GitHub Pages: **chưa chạy** (chỉ chạy được sau khi merge vào `main` và bật Pages). Đã chạy tay `node tools/dung-site.js` và thử `site/` dưới đường dẫn con.
- Thời gian một lượt 5–8 phút với bộ thật 5–8 nhiệm vụ (bộ mẫu chỉ có 2).
- Con chơi thử (đặc tả §8).
- Trình đọc màn hình.

## Lỗi còn tồn tại / cần Claude xem

1. `npm test` không chạy trên Node 20 + Windows (glob trong ngoặc kép). Đề nghị: ghi yêu cầu Node ≥ 21 vào README/`engines`, hoặc đổi thành `node --test tests/` (Node 20 hiểu thư mục; chưa thử trên Node 22).
2. Mảnh là `<span>` nằm trong dòng chữ: vùng chạm cao khoảng 35–38px (chữ 19px, dòng cao 38px, đệm 6px trên/dưới; chưa đo bằng máy), chưa đủ 44px theo chiều dọc; chiều ngang đủ vì mảnh là cụm chữ. Cụm rất ngắn (1 từ) sẽ khó chạm.
3. Chạm vào chữ thường không có phản hồi gì — trẻ có thể dò chỗ nào bấm được bằng cách chạm khắp nơi. Cần con chơi thử mới biết có thành vấn đề không.
4. Hồ sơ mở ra che nửa dưới màn hình; phải thu gọn mới bấm được nút bên dưới (hành vi cố ý, như ngăn kéo).
5. Sửa bất kỳ file nào của app phải tăng `PHIEN_BAN` trong `web/sw.js`, nếu không máy đã cài sẽ không thấy bản mới. `tools/dung-site.js` chỉ kiểm danh sách file, không kiểm được việc quên tăng phiên bản.
6. Icon app nằm ở `web/assets/app/` (AGENTS mục 7 chỉ nói `web/assets/<game>/`; icon là của cả app, không của riêng game nào).
7. Server chạy thử vẫn phục vụ `content/<game>/*.json` cho `/api/bo`; giao diện từ bước 5 không dùng nữa (chỉ đọc bộ mẫu).
8. Phần "Nạp bài" nằm cuối trang chính, sau 8 thẻ game: phụ huynh phải cuộn xuống.
