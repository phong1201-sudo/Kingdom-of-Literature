# Lệnh giao việc cho Ái phi AG — G01 Truy Tìm Bằng Chứng (bản web)

**Repo:** `phong1201-sudo/Kingdom-of-Literature`. **Nhánh:** `git fetch origin && git checkout -b feat/g01 origin/main`. Mở PR vào `main`, không tự merge.
**Đọc trước, theo thứ tự:** `AGENTS.md` → `docs/G01_TRUY_TIM_BANG_CHUNG.md` (đặc tả, quan trọng nhất) → `docs/01_KIEN_TRUC.md` §3 → `docs/MAU_NHAP_LIEU.md`.
Không sửa `core/`, các test có sẵn, `content/_mau/`. Thấy lõi sai → ghi vào báo cáo.
**Thư viện npm duy nhất được dùng:** `mammoth` (đã khai báo trong `package.json`, chạy `npm install` một lần).

Làm lần lượt, mỗi bước một commit, chạy `npm test` sau mỗi bước.

## Bước 0 — Đọc skill (không cài plugin)

`git clone --depth 1 https://github.com/abagames/agentic-gamedev-skills` ra **ngoài** repo. Chỉ đọc 5 file `.agents/skills/<tên>/SKILL.md` liệt kê ở đặc tả §6. Viết `docs/BUILD_SKILLS_USED.md`: tên skill, đường dẫn, điều đã áp dụng (mỗi skill 2–4 dòng). Không lấy skill retro/arcade/Godot.

## Bước 1 — Server tĩnh để chạy thử

`tools/chay-thu.js` dùng `node:http` thuần (không Express), cổng mặc định 5173:
- `/` → `web/`, `/core/` → `core/`, `/content/_mau/` → `content/_mau/` (giống hệt cấu trúc trên GitHub Pages). Đúng MIME cho `.js`, `.json`, `.css`, `.png`, `.jpg`, `.webp`, `.svg`; chặn `..`.
- `GET /api/bo?game=G01&nhap=0|1` → `[{ id, tieu_de, trang_thai, so_nhiem_vu, duong_dan }]`; mặc định chỉ `da_doi_chieu`, `nhap=1` thêm bản nháp và `_mau/`. Lọc bằng `kiemTraBo`; file lỗi thì bỏ qua và in lỗi ra console.
- Thêm script `"chay": "node tools/chay-thu.js"` vào `package.json`. In ra địa chỉ LAN để mở trên điện thoại cùng wifi.

## Bước 2 — Màn chơi G01

`web/index.html` (danh sách game, chỉ G01 mở) và `web/g01/`, làm đúng **đặc tả §3** (8 bước vòng chơi).
- `web/shared/doc-van-ban.js`: dựng văn bản từ `doan` (chuỗi = chữ thường, mảnh = `<span data-id>` chạm được, **trông như chữ thường**). Dùng lại cho G02–G06.
- Gọi lõi: `chamBangChung`, `goiYLamLai` (`../core/cham-bang-chung.js`), `chamTuKhoa`, `tachTu` (`../core/cham-tu-khoa.js`). Từ trong đề được gạch theo **vị trí** trong `tachTu(yeu_cau)`.
- Căn phòng: khung tranh tỉ lệ cố định, điểm chạm đặt theo % trong `web/g01/theme.js`; đồ vật thứ k mở `trang[k]`. Chưa có tranh: nền CSS + emoji, điểm chạm là nút có tên đồ vật.
- Tiến trình và lịch sử lượt: `localStorage` khóa `nguvan_g01`, bọc try/catch. `?nhap=1` hiện bộ nháp.
- Điện thoại trước: chữ ≥ 17px, vùng chạm ≥ 44px, không kéo-thả, không cuộn ngang ở 375px.

## Bước 3 — Chuyển Word → JSON

- `tools/word-sang-json.js`: hàm thuần `chuyenVanBanSangBo(text)` theo `MAU_NHAP_LIEU.md` (gồm `## đồ vật` → `trang`, `Từ khóa:` → `tu_khoa`, `[[...]]` → mảnh `m1, m2…` theo từng nhiệm vụ, `[...]` đơn giữ nguyên). Trả `{ bo, loi }`, rồi gộp lỗi của `kiemTraBo`. Bộ mới luôn `trang_thai: "nhap"`.
- CLI: `node tools/word-sang-json.js <file.docx>` → đọc bằng mammoth (`extractRawText`), ghi `content/g01/<Mã bộ>.json`, in lỗi tiếng Việt dễ hiểu kèm số nhiệm vụ.
- Được thêm test `tests/word-sang-json.test.js`: ví dụ trong `MAU_NHAP_LIEU.md` ra đúng; `[...]` đơn giữ nguyên; thiếu `Giải thích n` của mảnh nhiễu → lỗi; số đáp án vượt số mảnh → lỗi; từ khóa không có trong đề → lỗi.
- `tools/nguon-noi-dung.js` → sinh `docs/CONTENT_PROVENANCE.md` (bảng: mã bộ, trạng thái, bộ sách, bài, trang, người đối chiếu, ngày) từ mọi file trong `content/`.

## Bước 4 — Tự kiểm và báo cáo

- Chơi hết `?nhap=1` trên điện thoại thật (hoặc DevTools 375px): thử đủ đúng / sai / thiếu / thừa / bỏ qua / chấp nhận, làm lại 1 lần, chơi lại. Không `nhap` thì không thấy bộ mẫu.
- Đổi tên tệp tranh trong `theme.js` sang tệp khác → vẫn chơi được.
- Sửa hỏng một file JSON tạm thời → giao diện báo lỗi dễ hiểu, không trắng trang.
- Viết `docs/TEST_REPORT.md`: bảng ca kiểm thử, kết quả, đã test / chưa test, lỗi còn tồn tại, kèm 3 ảnh chụp màn hình điện thoại (`docs/img/`).
- Cập nhật `README.md` mục Chạy.
- Đẩy nhánh, mở PR vào `main`, báo cáo theo `AGENTS.md` mục 10. **Không báo PASS cho điều chưa chạy.**

## Bước 5 — Chạy không cần mạng (PWA) và Nạp bài trên máy (bổ sung 07/12)

Lý do: nội dung thật (thơ, SGK) **không bao giờ** lên mạng. App công khai chỉ có code; nội dung phụ huynh nạp trên điện thoại, lưu tại máy.

- **Đường dẫn tương đối** trong mọi import và tài nguyên (`AGENTS.md` mục 4).
- **PWA:** `web/manifest.webmanifest` (tên "Vương Quốc Ngôn Từ – Ngữ Văn", icon từ ảnh thám tử, `display: standalone`) + `web/sw.js` cache toàn bộ vỏ app (`web/`, `core/`, asset, thư viện). Mở lần đầu có mạng, sau đó chơi hoàn toàn offline. Có nút "Cập nhật" khi có bản mới.
- **Nạp bài:** nút ở màn chính, nhận `.docx` và `.json`.
  - `.docx`: đọc trong trình duyệt bằng `mammoth.browser.min.js` (lấy từ `node_modules/mammoth/mammoth.browser.min.js` sau `npm install`, chép vào `web/vendor/`, giữ file LICENSE) → `extractRawText`.
  - Hàm chuyển phải dùng chung cho CLI và trình duyệt: đặt ở `core/word-sang-bo.js` (**được phép** tạo file này trong `core/`), `tools/word-sang-json.js` chỉ là vỏ CLI gọi nó.
  - Bỏ qua mọi dòng trước dòng `Bộ:`, và mọi dòng ngoài khối `Văn bản:` không bắt đầu bằng khóa nào (trả về dạng cảnh báo, không phải lỗi). Mỗi khóa chỉ một dòng. Kiểm bằng `kiemTraBo`; lỗi → hiện danh sách lỗi tiếng Việt (kèm số nhiệm vụ), không lưu.
  - Lưu vào IndexedDB (kho `bo`, khóa = `Mã bộ`); nạp lại cùng mã → hỏi ghi đè. Có nút xóa bộ.
- **Danh sách bộ:** bộ đã nạp trên máy luôn hiện (gắn nhãn "Nháp" nếu `trang_thai` là `nhap`); bộ `_mau/` chỉ hiện với `?nhap=1`. API `/api/bo` ở bước 1 chỉ còn dùng cho bộ mẫu khi chạy thử.
- **Đưa lên GitHub Pages:** workflow `.github/workflows/pages.yml` chạy khi push `main`: dựng thư mục `site/` = nội dung `web/` + `core/` (thành `site/core/`) + `content/_mau/` (thành `site/content/_mau/`), rồi deploy bằng `actions/upload-pages-artifact` + `actions/deploy-pages`. **Không** đưa thư mục `content/` nào khác. Địa chỉ: `https://phong1201-sudo.github.io/Kingdom-of-Literature/`. Ghi vào báo cáo: Đại vương cần bật Settings → Pages → Source: GitHub Actions.
- Test: nạp `docs/MAU_NHAP_LIEU.md` (bản .docx tự tạo khi test) trên điện thoại, tắt wifi, chơi được; xóa bộ; nạp file lỗi thấy lỗi rõ ràng.
