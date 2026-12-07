// Màn chính: danh sách game (chỉ G01 mở). Tên game lấy theo docs/00_LO_TRINH.md.
import { h, batLoiToanTrang } from './shared/giao-dien.js';

batLoiToanTrang();

const GAME = [
  { ma: 'G01', ten: 'Truy Tìm Bằng Chứng', bieu_tuong: '🔍', ky_nang: 'Tìm và chọn bằng chứng trong văn bản', duong_dan: 'g01/' },
  { ma: 'G02', ten: 'Thợ Săn Đề Bài', bieu_tuong: '🎯', ky_nang: 'Phân tích yêu cầu' },
  { ma: 'G03', ten: 'Giải Mã Ý Nghĩa', bieu_tuong: '🗝️', ky_nang: 'Giải thích và suy luận' },
  { ma: 'G04', ten: 'Thợ Săn Ngôn Từ', bieu_tuong: '🏹', ky_nang: 'Nhận diện kiến thức tiếng Việt' },
  { ma: 'G05', ten: 'Người Dệt Thơ', bieu_tuong: '🧵', ky_nang: 'Phân tích thơ' },
  { ma: 'G06', ten: 'Thám Tử Cốt Truyện', bieu_tuong: '🕵️', ky_nang: 'Phân tích truyện' },
  { ma: 'G07', ten: 'Đấu Trường Lập Luận', bieu_tuong: '⚔️', ky_nang: 'Lập luận và phản biện' },
  { ma: 'G08', ten: 'Xưởng Chế Tác Bài Văn', bieu_tuong: '🛠️', ky_nang: 'Tạo lập và chỉnh sửa bài viết' },
];

const ds = document.getElementById('ds-game');
ds.replaceChildren(...GAME.map((g) => {
  const noiDung = [
    h('span', { class: 'bieu-tuong-game' }, g.bieu_tuong),
    h('span', { class: 'chu-game' },
      h('strong', {}, `${g.ma} · ${g.ten}`),
      h('span', { class: 'nho' }, g.duong_dan ? g.ky_nang : `${g.ky_nang} — sắp có`)),
  ];
  return g.duong_dan
    ? h('a', { class: 'the the-game', href: g.duong_dan + location.search }, noiDung)
    : h('div', { class: 'the the-game khoa', 'aria-disabled': 'true' }, noiDung, h('span', { 'aria-label': 'Chưa mở' }, '🔒'));
}));
