// G01 — Truy Tìm Bằng Chứng. Đặc tả: docs/G01_TRUY_TIM_BANG_CHUNG.md §3 (8 bước vòng chơi).
// Giao diện chỉ gọi lõi trong core/, không chép luật chấm. Không có văn bản/đáp án viết cứng.
import { chamBangChung, goiYLamLai, MUC } from '../core/cham-bang-chung.js';
import { chamTuKhoa, tachTu, chuanHoa } from '../core/cham-tu-khoa.js';
import { layCacManh } from '../core/van-ban.js';
import { dungVanBan, capNhatGach } from '../shared/doc-van-ban.js';
import { h, hoiXacNhan, batLoiToanTrang, cheDoNhap } from '../shared/giao-dien.js';
import { danhSachBoMau, danhSachBoTrenMay, taiBo, taiBoTrenMay } from '../shared/nguon-bo.js';
import { docLuu, ghiLuu } from '../shared/luu-tru.js';
import { dangKyPwa } from '../shared/pwa.js';
import { theme, duongDanAsset } from './theme.js';

const KHOA_LUU = 'nguvan_g01';
const NHAP = cheDoNhap();
const man = document.getElementById('man');

const TEN_MUC = {
  [MUC.DAT]: '✅ Đạt',
  [MUC.GAN_DAT]: '🟡 Gần đạt',
  [MUC.CHUA_DAT]: '❌ Chưa đạt',
  [MUC.BO_QUA]: '⏭️ Bỏ qua',
};
const NGUONG_THAP = 0.7; // dưới mức này thì coi là "thấp rõ" để gợi ý ở tổng kết

// ---------- Lưu tại máy ----------

function docDuLieu() {
  const d = docLuu(KHOA_LUU, {});
  return {
    lich_su: Array.isArray(d.lich_su) ? d.lich_su : [],
    dang_choi: d.dang_choi && typeof d.dang_choi === 'object' ? d.dang_choi : {},
    gan_nhat: d.gan_nhat && typeof d.gan_nhat === 'object' ? d.gan_nhat : {},
  };
}
function capNhatDuLieu(sua) {
  const d = docDuLieu();
  sua(d);
  if (d.lich_su.length > 2000) d.lich_su = d.lich_su.slice(-2000);
  ghiLuu(KHOA_LUU, d);
}

// ---------- Trạng thái lượt chơi ----------

/** @type {null | { bo, ketQua: object[], iNv: number, nv?: object, gachTu: Set<number>, chon: Set<string>, daXem: Set<number>, lan: number, lanDau?: object, tuKhoa?: object|null }} */
let tt = null;

function vaoNhiemVu(i) {
  tt.iNv = i;
  tt.nv = tt.bo.nhiem_vu[i];
  tt.gachTu = new Set();
  tt.chon = new Set();
  tt.daXem = new Set();
  tt.lan = 1;
  tt.lanDau = undefined;
  tt.tuKhoa = undefined;
  manNhiemVu();
}

function luuDangChoi() {
  capNhatDuLieu((d) => {
    d.dang_choi[tt.khoa] = { iNv: tt.ketQua.length, ketQua: tt.ketQua };
  });
}

// ---------- Khung chung ----------

function veMan(...con) {
  man.replaceChildren(...con.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  document.body.classList.remove('co-ho-so');
  window.scrollTo(0, 0);
}

function dauTrang(tieuDe, nutThoat = true) {
  return h('header', { class: 'dau-trang' },
    nutThoat ? h('button', { type: 'button', class: 'nut-nho', onclick: thoatVeDanhSach, 'aria-label': 'Về danh sách bộ' }, '←') : null,
    h('div', { class: 'tieu-de-trang' }, tieuDe));
}

async function thoatVeDanhSach() {
  if (tt && tt.nv && tt.ketQua.length < tt.bo.nhiem_vu.length) {
    const ok = await hoiXacNhan('Thoát về danh sách? Những nhiệm vụ đã xong được giữ lại, nhiệm vụ đang làm sẽ làm lại từ đầu.', { dongY: 'Thoát', huy: 'Ở lại' });
    if (!ok) return;
  }
  tt = null;
  manChonBo();
}

function tienDo() {
  return h('span', { class: 'nhan' }, `Nhiệm vụ ${tt.iNv + 1}/${tt.bo.nhiem_vu.length}`);
}

function hienLoi(tieuDe, dsLoi, hanhDong) {
  veMan(
    dauTrang('Truy Tìm Bằng Chứng', false),
    h('div', { class: 'thong-bao-loi', role: 'alert' },
      h('strong', {}, tieuDe),
      h('ul', {}, dsLoi.map((l) => h('li', {}, l))),
      h('p', { class: 'nho' }, 'Người soạn bài sửa file theo các dòng trên rồi nạp lại.')),
    h('div', { class: 'hang-nut' },
      h('button', { type: 'button', class: 'nut-chinh', onclick: hanhDong ?? manChonBo }, '← Về danh sách bộ')));
}

// ---------- Màn chọn bộ ----------

async function layDanhSach() {
  const loi = [];
  const ds = [];
  // Bộ nạp trên máy: luôn hiện (gắn nhãn "Nháp" nếu trang_thai là nhap).
  try {
    const may = await danhSachBoTrenMay('G01');
    may.sort((a, b) => String(b.luc_nap).localeCompare(String(a.luc_nap)));
    ds.push(...may.map((b) => ({ ...b, nguon: 'may' })));
  } catch (e) {
    loi.push(`Không đọc được bài trên máy: ${e.message}`);
  }
  // Bộ mẫu kỹ thuật: chỉ ở chế độ thử.
  if (NHAP) ds.push(...(await danhSachBoMau('G01')).map((b) => ({ ...b, nguon: 'mau' })));
  return { ds, loi };
}

async function manChonBo() {
  veMan(dauTrang('🔍 Truy Tìm Bằng Chứng', false), h('p', { class: 'nho' }, 'Đang tải danh sách bộ…'));
  const { ds, loi } = await layDanhSach();
  const du = docDuLieu();

  const the = ds.map((b) => {
    const khoa = khoaTienTrinh(b);
    const dang = du.dang_choi[khoa];
    const ganNhat = du.gan_nhat[khoa];
    return h('div', { class: 'the the-bo' },
      h('div', {}, h('strong', {}, b.tieu_de),
        b.trang_thai === 'nhap' ? h('span', { class: 'nhan nhan-nhap', style: { marginLeft: '8px' } }, 'Nháp') : null,
        b.nguon === 'mau' ? h('span', { class: 'nhan', style: { marginLeft: '8px' } }, 'Bộ mẫu') : null),
      h('div', { class: 'nho' }, `${b.so_nhiem_vu} nhiệm vụ`,
        ganNhat ? ` · Lần trước: ${ganNhat.so_dat}/${ganNhat.tong} đạt${ganNhat.perfect ? ' · PERFECT ⭐' : ''}` : ''),
      h('div', { class: 'hang-nut' },
        dang && dang.iNv > 0 && dang.iNv < b.so_nhiem_vu
          ? h('button', { type: 'button', class: 'nut-chinh', onclick: () => batDauBo(b, dang) }, `▶ Chơi tiếp (nhiệm vụ ${dang.iNv + 1})`)
          : null,
        h('button', { type: 'button', class: dang && dang.iNv > 0 ? '' : 'nut-chinh', onclick: () => batDauBo(b, null) },
          dang && dang.iNv > 0 ? 'Chơi từ đầu' : '▶ Chơi')));
  });

  veMan(
    dauTrang('🔍 Truy Tìm Bằng Chứng', false),
    h('p', {}, h('a', { class: 'nho', href: `../${location.search}` }, '← Về trang chính')),
    loi.length ? h('div', { class: 'thong-bao-loi' }, loi.map((l) => h('p', {}, l))) : null,
    the.length ? the : h('div', { class: 'the' },
      h('p', {}, 'Chưa có bộ bài nào trên máy này.'),
      h('p', { class: 'nho' }, 'Về trang chính, bấm "Nạp bài" và chọn file Word soạn theo mẫu.'),
      NHAP ? null : h('p', { class: 'nho' }, 'Bộ mẫu kỹ thuật chỉ hiện ở chế độ thử (thêm ?nhap=1 vào địa chỉ).'),
      h('a', { class: 'nut nut-chinh nut-rong', href: `../${location.search}` }, '📥 Về trang chính để nạp bài')),
    NHAP ? h('p', { class: 'nho' }, 'Đang ở chế độ thử: hiện cả bộ mẫu kỹ thuật.') : null);
}

/** Khóa lưu tiến trình: tách bộ trên máy với bộ mẫu dù trùng id. */
function khoaTienTrinh(b) {
  return `${b.nguon}:${b.id}`;
}

async function batDauBo(muc, dang) {
  veMan(dauTrang('🔍 Truy Tìm Bằng Chứng', false), h('p', { class: 'nho' }, 'Đang mở bộ…'));
  const { bo, loi } = muc.nguon === 'may' ? await taiBoTrenMay(muc.id) : await taiBo(muc.duong_dan);
  if (loi.length) return hienLoi('Bộ bài này có lỗi, chưa chơi được:', loi);
  const ketQua = dang && Array.isArray(dang.ketQua) && dang.ketQua.length < bo.nhiem_vu.length ? dang.ketQua : [];
  tt = { bo, ketQua, khoa: khoaTienTrinh(muc) };
  vaoNhiemVu(ketQua.length);
}

// ---------- Bước 1–2: Nhận nhiệm vụ, gạch từ khóa ----------

/** Tách đề thành các token hiển thị; token có chữ mang vị trí giống tachTu(yeu_cau). */
function tokenDe(yeuCau) {
  let viTri = 0;
  return String(yeuCau).split(/(\s+)/).filter((s) => s !== '').map((s) => {
    if (/^\s+$/.test(s) || !chuanHoa(s)) return { chu: s };
    return { chu: s, viTri: viTri++ };
  });
}

function dungDe({ choGach }) {
  const token = tokenDe(tt.nv.yeu_cau);
  // Kiểm chéo với lõi: số token có chữ phải bằng số từ của tachTu.
  console.assert(token.filter((t) => t.viTri !== undefined).length === tachTu(tt.nv.yeu_cau).length, 'tách từ lệch với lõi');
  const goc = h('p', { class: `de ${choGach ? 'de-gach-duoc' : ''}` });
  for (const t of token) {
    if (t.viTri === undefined) { goc.append(t.chu); continue; }
    const s = h('span', { class: `tu ${tt.gachTu.has(t.viTri) ? 'gach-chan' : ''}`, 'data-vi-tri': t.viTri }, t.chu);
    goc.append(s);
  }
  if (choGach) {
    goc.addEventListener('click', (e) => {
      const s = e.target.closest('.tu');
      if (!s) return;
      const i = Number(s.dataset.viTri);
      if (tt.gachTu.has(i)) tt.gachTu.delete(i); else tt.gachTu.add(i);
      s.classList.toggle('gach-chan', tt.gachTu.has(i));
    });
  }
  return goc;
}

function theThamTu(...loi) {
  const anh = duongDanAsset(theme.tham_tu.anh);
  return h('div', { class: 'the the-tham-tu' },
    anh ? h('img', { class: 'anh-tham-tu', src: anh, alt: theme.tham_tu.ten, width: 640, height: 1040, onerror: (e) => e.target.remove() }) : null,
    h('div', { class: 'bong-thoai' }, loi.map((l) => h('p', {}, l))));
}

function manNhiemVu() {
  veMan(
    dauTrang(tt.bo.tieu_de ?? 'Truy Tìm Bằng Chứng'),
    h('div', {}, tienDo()),
    theThamTu(...theme.tham_tu.loi_thoai),
    h('div', { class: 'the' },
      h('h2', {}, '📜 Yêu cầu'),
      dungDe({ choGach: true }),
      h('p', { class: 'nho' }, 'Chạm vào từng từ quan trọng để gạch chân. Chạm lại để bỏ gạch.')),
    h('div', { class: 'hang-nut' },
      h('button', { type: 'button', class: 'nut-chinh nut-rong', onclick: batDauDieuTra }, '🔍 Bắt đầu điều tra')),
  );
}

function batDauDieuTra() {
  tt.tuKhoa = chamTuKhoa(tt.nv, [...tt.gachTu]);
  vaoDieuTra();
}

function vaoDieuTra() {
  if (Array.isArray(tt.nv.trang) && tt.nv.trang.length) manPhong();
  else manTrang(null);
}

// ---------- Hồ sơ (thanh dưới đáy) ----------

function thanhHoSo() {
  const cacManh = layCacManh(tt.nv.van_ban);
  let mo = false;
  const thanh = h('div', { class: 'thanh-ho-so' });
  const ve = () => {
    const ds = [...tt.chon];
    thanh.replaceChildren(...[
      mo ? h('div', { class: 'ds-ho-so' },
        ds.length === 0
          ? h('p', { class: 'nho' }, 'Hồ sơ trống. Chạm vào cụm chữ trong văn bản để gạch làm manh mối.')
          : ds.map((id) => h('div', { class: 'muc-ho-so' },
            h('span', {}, `“${cacManh.get(id)}”`),
            h('button', { type: 'button', class: 'nut-nho nut-nguy', onclick: () => { tt.chon.delete(id); ve(); dongBoGach(); } }, 'Bỏ')))) : null,
      h('div', { class: 'hang-ho-so' },
        h('button', { type: 'button', class: 'nut-ho-so', 'aria-expanded': String(mo), onclick: () => { mo = !mo; ve(); } },
          `📁 Hồ sơ: ${ds.length} manh mối ${mo ? '▾' : '▴'}`),
        h('button', { type: 'button', class: 'nut-chinh', onclick: nopHoSo }, 'Nộp hồ sơ')),
    ].filter(Boolean));
  };
  thanh.veLai = ve;
  ve();
  return thanh;
}

let thanhHoSoHienTai = null;
let vungVanBanHienTai = null;

function dongBoGach() {
  if (vungVanBanHienTai) capNhatGach(vungVanBanHienTai, tt.chon);
}

function chamManh(id) {
  // Gạch / bỏ gạch; Set bảo đảm không thu trùng.
  if (tt.chon.has(id)) tt.chon.delete(id); else tt.chon.add(id);
  dongBoGach();
  thanhHoSoHienTai?.veLai();
}

function veManDieuTra(...con) {
  thanhHoSoHienTai = thanhHoSo();
  veMan(...con, thanhHoSoHienTai);
  document.body.classList.add('co-ho-so');
}

function dongDe() {
  return h('details', { class: 'the de-thu-gon' },
    h('summary', {}, '📜 Yêu cầu: ', h('span', { class: 'nho' }, '(chạm để xem)')),
    dungDe({ choGach: false }));
}

function nhanLanSua() {
  return tt.lan === 2 ? h('span', { class: 'nhan nhan-nhap' }, '✏️ Đang sửa hồ sơ (lần cuối)') : null;
}

// ---------- Bước 3: Căn phòng ----------

function manPhong() {
  vungVanBanHienTai = null;
  const trang = tt.nv.trang;
  const viTri = theme.do_vat;
  const khung = h('div', { class: 'khung-tranh', style: { aspectRatio: theme.phong.ti_le } });
  const anh = duongDanAsset(theme.phong.anh);
  if (anh) {
    khung.classList.add('co-tranh');
    khung.append(h('img', {
      class: 'anh-phong', src: anh, alt: '',
      onerror: (e) => { e.target.remove(); khung.classList.remove('co-tranh'); },
    }));
  }
  const nutDoVat = (k) => h('button', {
    type: 'button',
    class: `do-vat ${tt.daXem.has(k) ? 'da-xem' : ''}`,
    onclick: () => manTrang(k),
    'aria-label': `${trang[k].ten}${tt.daXem.has(k) ? ' (đã xem)' : ''}`,
  },
  h('span', { class: 'bieu-tuong' }, viTri[k]?.bieu_tuong ?? '📄'),
  h('span', { class: 'ten-do-vat' }, trang[k].ten, tt.daXem.has(k) ? ' ✓' : ''));

  const du = [];
  trang.forEach((_, k) => {
    if (viTri[k]) {
      const n = nutDoVat(k);
      n.style.left = `${viTri[k].x}%`;
      n.style.top = `${viTri[k].y}%`;
      khung.append(n);
    } else {
      du.push(nutDoVat(k));
    }
  });

  veManDieuTra(
    dauTrang(tt.bo.tieu_de ?? 'Truy Tìm Bằng Chứng'),
    h('div', { class: 'hang-nhan' }, tienDo(), nhanLanSua()),
    dongDe(),
    h('p', { class: 'nho' }, theme.tham_tu.loi_thoai_phong, ` (Đã xem ${tt.daXem.size}/${trang.length})`),
    khung,
    du.length ? h('div', { class: 'do-vat-du' }, du) : null,
    h('div', { class: 'hang-nut' },
      h('button', { type: 'button', onclick: () => manTrang(null) }, '📖 Xem toàn văn')));
}

// ---------- Bước 4: Điều tra trên trang ----------

/** k = chỉ số trang (đồ vật); null = toàn văn. */
function manTrang(k) {
  const nv = tt.nv;
  const coPhong = Array.isArray(nv.trang) && nv.trang.length > 0;
  const laToanVan = k === null;
  if (!laToanVan) tt.daXem.add(k);
  const vung = dungVanBan(nv.van_ban, {
    chiSoDoan: laToanVan ? undefined : nv.trang[k].doan,
    daChon: tt.chon,
    khiChamManh: chamManh,
  });
  vungVanBanHienTai = vung;
  const tieuDe = laToanVan
    ? h('div', {},
      h('h2', {}, nv.van_ban.tieu_de || 'Văn bản'),
      nv.van_ban.tac_gia ? h('p', { class: 'nho' }, nv.van_ban.tac_gia) : null)
    : h('h2', {}, `${theme.do_vat[k]?.bieu_tuong ?? '📄'} ${nv.trang[k].ten}`);

  veManDieuTra(
    dauTrang(tt.bo.tieu_de ?? 'Truy Tìm Bằng Chứng'),
    h('div', { class: 'hang-nhan' }, tienDo(), nhanLanSua()),
    dongDe(),
    coPhong ? h('div', { class: 'hang-nut' }, h('button', { type: 'button', onclick: manPhong }, '← Về căn phòng')) : null,
    tieuDe,
    h('p', { class: 'nho' }, 'Chạm vào cụm chữ là manh mối để gạch đỏ. Chạm lại để bỏ gạch.'),
    vung,
    coPhong ? h('div', { class: 'hang-nut' }, h('button', { type: 'button', onclick: manPhong }, '← Về căn phòng')) : null);
}

// ---------- Bước 5–6: Nộp, gợi ý làm lại ----------

async function nopHoSo() {
  if (tt.chon.size === 0) {
    const ok = await hoiXacNhan('Hồ sơ đang trống. Nộp bây giờ sẽ tính là bỏ qua nhiệm vụ này. Vẫn nộp?', { dongY: 'Vẫn nộp', huy: 'Điều tra tiếp' });
    if (!ok) return;
  }
  const kq = chamBangChung(tt.nv, [...tt.chon]);
  ghiLichSu(kq);
  if (tt.lan === 1) tt.lanDau = kq;
  if (kq.muc !== MUC.DAT && tt.lan === 1) manGoiY(kq);
  else manPhanHoi(kq);
}

function ghiLichSu(kq) {
  capNhatDuLieu((d) => {
    d.lich_su.push({
      userId: 'may-nay', game: 'G01', boNhiemVu: tt.bo.id, taskId: tt.nv.id,
      lan: tt.lan, muc: kq.muc, chiSo: kq.chiSo,
      tuKhoa: tt.tuKhoa ? { ti_le: tt.tuKhoa.ti_le, so_tu_thua: tt.tuKhoa.so_tu_thua } : null,
      luc: new Date().toISOString(),
    });
  });
}

function manGoiY(kq) {
  const g = goiYLamLai(tt.nv, kq);
  const dong = [];
  if (g.con_thieu > 0) dong.push(`Hồ sơ còn thiếu ${g.con_thieu} chi tiết.`);
  if (g.khong_phu_hop > 0) dong.push(`Có ${g.khong_phu_hop} chi tiết chưa trả lời đúng câu hỏi.`);
  veMan(
    dauTrang(tt.bo.tieu_de ?? 'Truy Tìm Bằng Chứng'),
    h('div', {}, tienDo()),
    theThamTu('Khoan đã, hồ sơ chưa ổn lắm!', ...dong, 'Đọc lại yêu cầu và văn bản, con được sửa một lần.'),
    h('div', { class: 'hang-nut' },
      h('button', { type: 'button', class: 'nut-chinh', onclick: () => { tt.lan = 2; vaoDieuTra(); } }, '✏️ Sửa hồ sơ (còn 1 lần)'),
      h('button', { type: 'button', onclick: () => manPhanHoi(kq) }, 'Xem kết quả luôn')));
}

// ---------- Bước 7: Phản hồi ----------

function manPhanHoi(kq) {
  const nv = tt.nv;
  const cacManh = layCacManh(nv.van_ban);
  const lyDo = (id) => nv.phan_hoi?.[id] ? h('div', { class: 'ly-do' }, nv.phan_hoi[id]) : null;
  const loai = new Map();
  for (const id of kq.chiTiet.dung) loai.set(id, 'dung');
  for (const id of kq.chiTiet.chap_nhan) loai.set(id, 'chap_nhan');
  for (const id of kq.chiTiet.thua) loai.set(id, 'thua');
  for (const id of kq.chiTiet.bo_sot) loai.set(id, 'bo_sot');
  const NHAN = {
    dung: '✅ Đúng',
    chap_nhan: '🟡 Chấp nhận',
    thua: '❌ Thừa',
    bo_sot: '🔍 Bỏ sót',
  };
  // Theo thứ tự xuất hiện trong văn bản.
  const dsMuc = [...cacManh.keys()].filter((id) => loai.has(id)).map((id) =>
    h('li', { class: `phan-hoi-manh pm-${loai.get(id)}` },
      h('div', {}, h('strong', {}, NHAN[loai.get(id)]), ' — “', cacManh.get(id), '”'),
      lyDo(id)));

  const tk = tt.tuKhoa;
  const theTuKhoa = tk ? h('div', { class: 'the' },
    h('h3', {}, '📜 Từ khóa trong yêu cầu'),
    tk.trung.length ? h('p', {}, '✅ Gạch đúng: ', tk.trung.map((c) => `“${c}”`).join(', ')) : null,
    tk.sot.length ? h('p', {}, '🔍 Còn sót: ', tk.sot.map((c) => `“${c}”`).join(', ')) : null,
    tk.so_tu_thua ? h('p', { class: 'nho' }, `Gạch thêm ${tk.so_tu_thua} từ không phải từ khóa.`) : null) : null;

  const laCuoi = tt.iNv === tt.bo.nhiem_vu.length - 1;
  tt.ketQua.push({
    taskId: nv.id,
    mucLanDau: (tt.lanDau ?? kq).muc,
    muc: kq.muc,
    chiSo: kq.chiSo,
    tuKhoa: tk ? { ti_le: tk.ti_le, so_tu_thua: tk.so_tu_thua } : null,
  });
  luuDangChoi();

  veMan(
    dauTrang(tt.bo.tieu_de ?? 'Truy Tìm Bằng Chứng'),
    h('div', {}, tienDo()),
    h('div', { class: `the ket-qua kq-${kq.muc}` },
      h('div', { class: 'muc-lon' }, TEN_MUC[kq.muc]),
      h('div', { class: 'nho' },
        `Đủ bằng chứng: ${Math.round(kq.chiSo.do_day_du * 100)}%`,
        kq.chiSo.do_chinh_xac === null ? '' : ` · Chọn đúng: ${Math.round(kq.chiSo.do_chinh_xac * 100)}%`)),
    dsMuc.length ? h('div', { class: 'the' }, h('h3', {}, '🗂️ Từng manh mối'), h('ul', { class: 'ds-phan-hoi' }, dsMuc)) : null,
    theTuKhoa,
    nv.giai_thich_chung ? h('div', { class: 'the' }, h('h3', {}, '💡 Giải thích chung'), h('p', {}, nv.giai_thich_chung)) : null,
    h('div', { class: 'hang-nut' },
      h('button', { type: 'button', class: 'nut-chinh nut-rong', onclick: () => (laCuoi ? manTongKet() : vaoNhiemVu(tt.iNv + 1)) },
        laCuoi ? '🏁 Xem tổng kết' : 'Nhiệm vụ tiếp →')));
}

// ---------- Bước 8: Tổng kết ----------

function trungBinh(ds) {
  const so = ds.filter((x) => typeof x === 'number');
  return so.length ? so.reduce((a, b) => a + b, 0) / so.length : null;
}
const phanTram = (x) => (x === null ? '—' : `${Math.round(x * 100)}%`);

function manTongKet() {
  const kq = tt.ketQua;
  const tong = kq.length;
  const dem = (m) => kq.filter((r) => r.muc === m).length;
  const perfect = tong > 0 && kq.every((r) => r.mucLanDau === MUC.DAT);
  const tiLeTuKhoa = trungBinh(kq.map((r) => r.tuKhoa?.ti_le));
  const tuThua = kq.reduce((a, r) => a + (r.tuKhoa?.so_tu_thua ?? 0), 0);
  const dayDu = trungBinh(kq.map((r) => r.chiSo.do_day_du));
  const chinhXac = trungBinh(kq.map((r) => r.chiSo.do_chinh_xac));

  const goiY = [];
  if (chinhXac !== null && chinhXac < NGUONG_THAP) goiY.push('Con hay chọn thừa: trước khi gạch, tự hỏi chi tiết này có trả lời đúng câu hỏi không.');
  if (dayDu !== null && dayDu < NGUONG_THAP) goiY.push('Con hay bỏ sót: đọc hết mọi trang (mọi đồ vật) trước khi nộp.');
  if (tiLeTuKhoa !== null && tiLeTuKhoa < NGUONG_THAP) goiY.push('Con chưa gạch đúng từ khóa: tìm từ nói rõ đề hỏi về điều gì.');

  capNhatDuLieu((d) => {
    delete d.dang_choi[tt.khoa];
    d.gan_nhat[tt.khoa] = { so_dat: dem(MUC.DAT), tong, perfect, luc: new Date().toISOString() };
  });

  const boDangChoi = tt.bo;
  const khoaDangChoi = tt.khoa;
  veMan(
    dauTrang(tt.bo.tieu_de ?? 'Truy Tìm Bằng Chứng'),
    h('h1', {}, '🏁 Tổng kết'),
    perfect ? h('div', { class: 'the perfect' }, '⭐ PERFECT! Mọi nhiệm vụ đều đạt ngay lần đầu.') : null,
    h('div', { class: 'the' },
      h('p', {}, `${TEN_MUC[MUC.DAT]}: ${dem(MUC.DAT)} · ${TEN_MUC[MUC.GAN_DAT]}: ${dem(MUC.GAN_DAT)} · ${TEN_MUC[MUC.CHUA_DAT]}: ${dem(MUC.CHUA_DAT)} · ${TEN_MUC[MUC.BO_QUA]}: ${dem(MUC.BO_QUA)}`)),
    h('div', { class: 'the' },
      h('h3', {}, 'Kỹ năng'),
      h('table', { class: 'bang-ky-nang' },
        h('tbody', {},
          h('tr', {}, h('th', {}, '📜 Hiểu yêu cầu'), h('td', {}, tiLeTuKhoa === null ? 'Bộ này không chấm từ khóa' : `${phanTram(tiLeTuKhoa)} từ khóa gạch đúng${tuThua ? ` · ${tuThua} từ gạch thừa` : ''}`)),
          h('tr', {}, h('th', {}, '🔍 Độ bao phủ'), h('td', {}, `${phanTram(dayDu)} bằng chứng tìm được`)),
          h('tr', {}, h('th', {}, '🎯 Độ chính xác'), h('td', {}, `${phanTram(chinhXac)} manh mối chọn đúng`))))),
    goiY.length ? h('div', { class: 'the' }, h('h3', {}, '💡 Lần sau thử'), h('ul', {}, goiY.map((g) => h('li', {}, g)))) : null,
    h('div', { class: 'hang-nut' },
      h('button', { type: 'button', class: 'nut-chinh', onclick: () => { tt = { bo: boDangChoi, ketQua: [], khoa: khoaDangChoi }; vaoNhiemVu(0); } }, '🔁 Chơi lại'),
      h('button', { type: 'button', onclick: () => { tt = null; manChonBo(); } }, 'Chọn bộ khác')));
}

// ---------- Khởi động ----------

batLoiToanTrang();
dangKyPwa();
manChonBo();
