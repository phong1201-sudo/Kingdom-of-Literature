// Màn chính: danh sách game (chỉ G01 mở) và Nạp bài. Tên game lấy theo docs/00_LO_TRINH.md.
import { h, hoiXacNhan, batLoiToanTrang } from './shared/giao-dien.js';
import { docFileBo } from './shared/nap-bai.js';
import { layTatCaBo, layBo, luuBo, xoaBo } from './shared/kho-bo.js';
import { dangKyPwa } from './shared/pwa.js';

batLoiToanTrang();
dangKyPwa();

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

// ---------- Danh sách game ----------

document.getElementById('ds-game').replaceChildren(...GAME.map((g) => {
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

// ---------- Nạp bài ----------

const oFile = document.getElementById('o-file');
const ketQuaNap = document.getElementById('ket-qua-nap');
const dsDaNap = document.getElementById('ds-da-nap');

document.getElementById('nut-nap').addEventListener('click', () => oFile.click());
oFile.addEventListener('change', async () => {
  const file = oFile.files?.[0];
  oFile.value = ''; // cho phép chọn lại cùng file
  if (file) await napFile(file);
});

function hienKetQua(...con) {
  ketQuaNap.replaceChildren(...con.flat().filter(Boolean));
  ketQuaNap.scrollIntoView({ block: 'nearest' });
}

async function napFile(file) {
  hienKetQua(h('p', { class: 'nho' }, `Đang đọc "${file.name}"…`));
  const { bo, loi, canh_bao: canhBao } = await docFileBo(file);
  const khoiCanhBao = canhBao.length
    ? h('details', { class: 'canh-bao' }, h('summary', {}, `⚠ ${canhBao.length} dòng bị bỏ qua (chỉ là cảnh báo)`),
      h('ul', {}, canhBao.map((c) => h('li', {}, c))))
    : null;
  if (loi.length || !bo) {
    return hienKetQua(h('div', { class: 'thong-bao-loi', role: 'alert' },
      h('strong', {}, `Chưa nạp được "${file.name}" — ${loi.length} lỗi cần sửa:`),
      h('ul', {}, loi.map((l) => h('li', {}, l))),
      h('p', { class: 'nho' }, 'Sửa file Word theo các dòng trên rồi nạp lại. Bài chưa được lưu.')), khoiCanhBao);
  }
  try {
    if (await layBo(bo.id)) {
      const ok = await hoiXacNhan(`Trên máy đã có bộ "${bo.id}". Ghi đè bằng bản mới?`, { dongY: 'Ghi đè', huy: 'Giữ bản cũ' });
      if (!ok) return hienKetQua(h('p', { class: 'nho' }, 'Đã giữ bản cũ, không nạp.'));
    }
    await luuBo(bo);
  } catch (e) {
    return hienKetQua(h('div', { class: 'thong-bao-loi', role: 'alert' }, `Không lưu được vào máy: ${e.message}`));
  }
  hienKetQua(h('div', { class: 'the thanh-cong', role: 'status' },
    `✅ Đã nạp "${bo.tieu_de || bo.id}" (${bo.nhiem_vu.length} nhiệm vụ)${bo.trang_thai === 'nhap' ? ' — bản nháp' : ''}.`), khoiCanhBao);
  await veDaNap();
}

async function veDaNap() {
  let ds;
  try {
    ds = await layTatCaBo();
  } catch (e) {
    dsDaNap.replaceChildren(h('p', { class: 'thong-bao-loi' }, e.message));
    return;
  }
  if (!ds.length) {
    dsDaNap.replaceChildren(h('p', { class: 'nho' }, 'Chưa có bài nào trên máy này.'));
    return;
  }
  ds.sort((a, b) => String(b.luc_nap).localeCompare(String(a.luc_nap)));
  dsDaNap.replaceChildren(...ds.map(({ id, bo, luc_nap: luc }) => h('div', { class: 'the the-da-nap' },
    h('div', { class: 'chu-da-nap' },
      h('strong', {}, bo.tieu_de || id),
      bo.trang_thai === 'nhap' ? h('span', { class: 'nhan nhan-nhap' }, 'Nháp') : null,
      h('div', { class: 'nho' }, `${bo.game} · ${bo.nhiem_vu?.length ?? 0} nhiệm vụ · mã ${id} · nạp ${new Date(luc).toLocaleDateString('vi-VN')}`)),
    h('button', {
      type: 'button', class: 'nut-nho nut-nguy', 'aria-label': `Xóa bộ ${id}`,
      onclick: async () => {
        if (!(await hoiXacNhan(`Xóa bộ "${bo.tieu_de || id}" khỏi máy này?`, { dongY: 'Xóa', huy: 'Thôi' }))) return;
        await xoaBo(id);
        hienKetQua(h('p', { class: 'nho' }, `Đã xóa "${bo.tieu_de || id}".`));
        await veDaNap();
      },
    }, 'Xóa'))));
}

veDaNap();
