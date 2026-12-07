# Kiến trúc chung — Ngữ Văn (Kingdom of Literature)

Tài liệu cho Claude và Ái phi AG. Giữ ngắn; chỉ ghi những gì đã chốt.

## 1. Mô hình chạy

- Repo riêng `Kingdom-of-Literature`, tách khỏi Quiz Battle (có thể ghép vào sảnh sau bằng cách chép thư mục).
- **App công khai chỉ có code** (GitHub Pages, PWA chạy offline). **Nội dung thật không bao giờ lên mạng:** phụ huynh nạp file Word trên điện thoại (nút "Nạp bài"), game đọc tại máy, lưu IndexedDB.
- Tiến trình, lịch sử lượt, sổ nhiệm vụ chưa đạt: lưu tại máy.

## 2. Cấu trúc thư mục

```
Kingdom-of-Literature/
├── AGENTS.md          # luật cho agent
├── docs/              # lộ trình, kiến trúc, đặc tả từng game, lệnh giao việc AG_*
├── content/_mau/      # bộ mẫu kỹ thuật, KHÔNG phải nội dung SGK (thư mục content khác bị chặn commit)
├── core/              # logic thuần (chấm điểm, kiểm tra, chuyển Word) — chạy cả trình duyệt lẫn Node
├── web/               # giao diện + PWA; web/<game>/, web/shared/, web/assets/<game>/, web/vendor/
├── tools/             # CLI: kiểm tra nội dung, chuyển Word → JSON, server chạy thử
└── tests/             # node:test
```

Trên GitHub Pages và server chạy thử, cấu trúc phục vụ giống nhau: `/` = `web/`, `/core/` = `core/`, `/content/_mau/`. Vì vậy mọi import dùng đường dẫn tương đối.

## 3. Lược đồ nội dung

Một file JSON = một **bộ nhiệm vụ** (thường ứng với một bài trong SGK).

```jsonc
{
  "id": "g01-ktt-bai1",            // duy nhất toàn series
  "game": "G01",
  "tieu_de": "Bài 1 — ...",
  "trang_thai": "nhap",             // "nhap" | "da_doi_chieu"
  "nguon": {
    "bo_sach": "",                  // Kết nối tri thức / Chân trời sáng tạo / Cánh diều
    "lop": 8, "tap": 1,
    "bai": "", "trang": "",
    "tai_lieu_khac": "",            // SGV, đề cương của cô...
    "doi_chieu_boi": "", "ngay_doi_chieu": ""
  },
  "nhiem_vu": [ /* theo lược đồ riêng của từng game, xem docs/Gxx_*.md */ ]
}
```

**Luật bắt buộc** (script `tools/kiem-tra-noi-dung.js` kiểm):
- `trang_thai: "da_doi_chieu"` ⇒ `nguon.bo_sach`, `nguon.bai`, `nguon.doi_chieu_boi`, `nguon.ngay_doi_chieu` không được trống.
- Mọi id được tham chiếu (đáp án, phản hồi) phải tồn tại trong văn bản.
- Thư mục `content/_mau/` chỉ được chứa `trang_thai: "nhap"`.

### 3.1 Văn bản và "mảnh" chọn được

Văn bản là mảng đoạn; mỗi đoạn là mảng phần tử. Phần tử là **chuỗi** (chữ thường, không chọn được) hoặc **mảnh** `{ "id", "t" }` (chạm để chọn được). Người soạn quyết định mảnh nào chọn được — cả bằng chứng đúng lẫn chi tiết nhiễu đều phải là mảnh, nếu không người chơi chỉ cần đoán chỗ nào bấm được.

```json
"van_ban": {
  "tieu_de": "...", "tac_gia": "",
  "doan": [
    ["Chữ thường ", {"id": "m1", "t": "cụm chọn được"}, " chữ thường."]
  ]
}
```

Một mảnh có thể là một từ, một cụm, một câu thơ — tùy kỹ năng. Thơ nên để mỗi dòng thơ là một đoạn.

## 4. Lõi chấm điểm

- Viết thành hàm thuần trong `core/`, không đụng DOM, không đụng mạng.
- Mỗi game xuất **chỉ số kỹ năng** (không chỉ điểm). G01: `do_day_du`, `do_chinh_xac`, `muc` (`dat` / `gan_dat` / `chua_dat` / `bo_qua`).
- Có test cho đủ 5 trường hợp: đúng, sai, thiếu, thừa, bỏ qua.

## 5. Hồ sơ kỹ năng (lưu tại máy)

```jsonc
{ "userId": "...", "game": "G01", "boNhiemVu": "g01-ktt-bai1", "taskId": "nv1",
  "lan": 2, "muc": "gan_dat", "chiSo": { "do_day_du": 0.67, "do_chinh_xac": 1 }, "luc": "ISO time" }
```

Lưu từng lượt (không ghi đè) để thấy tiến bộ. Màn tổng kết tổng hợp theo kỹ năng, không chỉ theo điểm.

## 6. Nhập liệu

Phụ huynh soạn trong Word theo `docs/MAU_NHAP_LIEU.md`, chép vào điện thoại, bấm "Nạp bài" → `core/word-sang-bo.js` chuyển thành bộ JSON ngay trên máy, `kiemTraBo` kiểm tra, lưu IndexedDB. CLI `tools/word-sang-json.js` dùng chung hàm đó để kiểm tra trên máy tính.

## 7. Phân việc

| Việc | Ai |
|---|---|
| Đặc tả, lược đồ, lõi chấm điểm, test lõi, review, merge | Claude |
| Giao diện, PWA, Nạp bài, chuyển Word → JSON, asset | Ái phi AG |
| Soạn và đối chiếu nội dung | Đại vương |
