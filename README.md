# Kingdom of Literature — Vương Quốc Ngôn Từ (Ngữ Văn)

Series mini-game rèn kỹ năng Ngữ văn cho học sinh. App chạy offline trên điện thoại (PWA); **nội dung bài học do phụ huynh nạp ngay trên máy, không lên mạng.**

| Tài liệu | Nội dung |
|---|---|
| [docs/00_LO_TRINH.md](docs/00_LO_TRINH.md) | Lộ trình 8 game (+ ứng viên G09–G13), tiêu chí nghiệm thu, tiến độ |
| [docs/01_KIEN_TRUC.md](docs/01_KIEN_TRUC.md) | Mô hình chạy, cấu trúc thư mục, lược đồ nội dung |
| [docs/G01_TRUY_TIM_BANG_CHUNG.md](docs/G01_TRUY_TIM_BANG_CHUNG.md) | Đặc tả G01 |
| [docs/AG_G01.md](docs/AG_G01.md) | Lệnh giao việc cho Ái phi AG |
| [docs/MAU_NHAP_LIEU.md](docs/MAU_NHAP_LIEU.md) | Mẫu soạn bài bằng Word |
| [AGENTS.md](AGENTS.md) | Luật cho agent |

## Chạy

```bash
npm install          # một lần
npm run kiem-tra     # kiểm tra file nội dung
npm test             # test (Node ≥ 21; Node 20 trên Windows dùng: node --test tests/)
npm run chay         # server chạy thử, cổng 5173 (đổi: npm run chay -- --port 8080)
```

`npm run chay` in ra hai địa chỉ:
- **Máy này:** `http://localhost:5173/` — trang chính, chọn G01.
- **Điện thoại cùng wifi:** `http://<IP máy tính>:5173/` (nếu không mở được, cho phép Node qua tường lửa Windows).

Bộ nháp và bộ mẫu `content/_mau/` chỉ hiện khi thêm `?nhap=1`, vd `http://localhost:5173/g01/?nhap=1`.

Chuyển bài soạn Word thành bộ JSON trên máy tính (để kiểm tra trước khi nạp):

```bash
node tools/word-sang-json.js "Bai1.docx"   # → content/g01/<Mã bộ>.json (không lên GitHub)
npm run nguon                               # cập nhật docs/CONTENT_PROVENANCE.md
```

Kết quả kiểm thử: [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Quy trình thêm một game

1. Bàn thiết kế → chốt `docs/Gxx_<TEN>.md`.
2. Claude viết lõi chấm điểm + test (nếu luật chấm mới) và `docs/AG_Gxx.md`.
3. AG làm trên nhánh `feat/gxx`, PR vào `main`.
4. Claude review; Đại vương merge.
5. Đại vương nạp bài thật trên điện thoại, cho con chơi thử, ghi "Sau chơi thử".
