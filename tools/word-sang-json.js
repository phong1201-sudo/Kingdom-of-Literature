#!/usr/bin/env node
// Chuyển bài soạn trong Word (theo docs/MAU_NHAP_LIEU.md) thành bộ JSON G01.
// Hàm thuần chuyenVanBanSangBo(text) + vỏ CLI.
// Chạy: node tools/word-sang-json.js <file.docx>   → ghi content/g01/<Mã bộ>.json
import { kiemTraBo } from '../core/kiem-tra-noi-dung.js';

const KHOA_BO = {
  'bộ': 'tieu_de',
  'mã bộ': 'id',
  'bộ sách': 'bo_sach',
  'lớp': 'lop',
  'tập': 'tap',
  'bài': 'bai',
  'trang': 'trang',
  'tài liệu khác': 'tai_lieu_khac',
};
const KHOA_NV = ['văn bản', 'yêu cầu', 'từ khóa', 'đáp án', 'chấp nhận', 'tối thiểu', 'giải thích chung'];
const RE_NHIEM_VU = /^nhiệm\s*vụ\s*(\d+)?\s*[.:]?\s*$/iu;
const RE_KHOA = /^([^:[\]]{1,40}?)\s*:\s*(.*)$/u;
const RE_GIAI_THICH = /^giải\s+thích\s+(\d+)$/iu;

const chuanKhoa = (s) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
  .replace(/^tu khoa$/, 'từ khóa').replace('từ khoá', 'từ khóa');
const catNgan = (s, n = 60) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** Đọc dòng "Khóa: giá trị"; trả null nếu không phải dòng khóa. */
function docKhoa(dong) {
  const m = RE_KHOA.exec(dong);
  if (!m) return null;
  return { khoa: chuanKhoa(m[1]), giaTri: m[2].trim() };
}

/** "1, 3, 4" → [1,3,4]; báo lỗi cho phần không phải số. */
function docDanhSachSo(chuoi, tenKhoa, them) {
  const ketQua = [];
  for (const p of chuoi.split(/[,;\s]+/).filter(Boolean)) {
    if (/^\d+$/.test(p) && Number(p) >= 1) ketQua.push(Number(p));
    else them(`dòng "${tenKhoa}:" có "${p}" không phải số thứ tự mảnh`);
  }
  return ketQua;
}

/** Tách một dòng văn bản thành các phần tử đoạn; [[...]] → mảnh. */
function tachDong(dong, demManh, them) {
  const doan = [];
  let viTri = 0;
  for (const m of dong.matchAll(/\[\[(.*?)\]\]/gu)) {
    if (m.index > viTri) doan.push(dong.slice(viTri, m.index));
    const t = m[1].trim();
    if (!t) {
      them(`có cặp [[ ]] rỗng ở dòng "${catNgan(dong)}"`);
    } else {
      demManh.so++;
      doan.push({ id: `m${demManh.so}`, t });
    }
    viTri = m.index + m[0].length;
  }
  if (viTri < dong.length) doan.push(dong.slice(viTri));
  const conLai = dong.replace(/\[\[(.*?)\]\]/gu, '');
  if (conLai.includes('[[') || conLai.includes(']]')) them(`dòng "${catNgan(dong)}" có [[ hoặc ]] chưa khép`);
  return doan;
}

/**
 * Chuyển văn bản thô (Word → extractRawText) thành bộ G01.
 * @param {string} text
 * @returns {{ bo: object|null, loi: string[], canh_bao: string[] }}
 *   loi: lỗi tiếng Việt (kèm số nhiệm vụ), đã gộp lỗi của kiemTraBo. canh_bao: dòng bị bỏ qua.
 */
export function chuyenVanBanSangBo(text) {
  const loi = [];
  const canhBao = [];
  const dong = String(text ?? '').normalize('NFC').replace(/ /g, ' ').split(/\r?\n/).map((d) => d.trim());

  const iBo = dong.findIndex((d) => docKhoa(d)?.khoa === 'bộ');
  if (iBo < 0) return { bo: null, loi: ['Không thấy dòng "Bộ:" — mọi dòng trước dòng này bị bỏ qua, nên file chưa có bài nào.'], canh_bao: [] };

  const bo = {
    id: '',
    game: 'G01',
    tieu_de: '',
    trang_thai: 'nhap', // bộ mới luôn là nháp; chỉ người đối chiếu mới đổi
    nguon: { bo_sach: '', lop: '', tap: '', bai: '', trang: '', tai_lieu_khac: '', doi_chieu_boi: '', ngay_doi_chieu: '' },
    nhiem_vu: [],
  };

  let nv = null; // nhiệm vụ đang đọc
  let trongVanBan = false;

  const ketThucNhiemVu = () => {
    if (!nv) return;
    loi.push(...hoanTatNhiemVu(nv));
    bo.nhiem_vu.push(nv.duLieu);
    nv = null;
  };

  for (let i = iBo; i < dong.length; i++) {
    const d = dong[i];
    if (!d) continue;

    if (RE_NHIEM_VU.test(d)) {
      ketThucNhiemVu();
      trongVanBan = false;
      const so = bo.nhiem_vu.length + 1;
      nv = taoNhiemVu(so);
      continue;
    }

    const k = docKhoa(d);

    if (trongVanBan) {
      if (k?.khoa === 'yêu cầu') {
        trongVanBan = false; // rơi xuống xử lý khóa bên dưới
      } else {
        if (d.startsWith('##')) {
          nv.trang.push({ ten: d.replace(/^#+/, '').trim(), doan: [] });
        } else {
          const doan = tachDong(d, nv.demManh, nv.them);
          if (nv.trang.length) nv.trang[nv.trang.length - 1].doan.push(nv.duLieu.van_ban.doan.length);
          else nv.doanTruocTrang++;
          nv.duLieu.van_ban.doan.push(doan);
        }
        continue;
      }
    }

    if (!nv) {
      // Phần đầu bộ
      if (k && k.khoa in KHOA_BO) {
        const truong = KHOA_BO[k.khoa];
        if (truong === 'tieu_de') bo.tieu_de = k.giaTri;
        else if (truong === 'id') bo.id = k.giaTri;
        else if (truong === 'lop' || truong === 'tap') bo.nguon[truong] = /^\d+$/.test(k.giaTri) ? Number(k.giaTri) : k.giaTri;
        else bo.nguon[truong] = k.giaTri;
      } else {
        canhBao.push(`Bỏ qua dòng "${catNgan(d)}" (không bắt đầu bằng khóa nào).`);
      }
      continue;
    }

    // Trong một nhiệm vụ, ngoài khối Văn bản
    const gt = k && RE_GIAI_THICH.exec(k.khoa);
    if (k && (KHOA_NV.includes(k.khoa) || gt)) {
      const tenKhoa = gt ? `giải thích ${gt[1]}` : k.khoa;
      if (nv.daGap.has(tenKhoa)) nv.them(`dòng "${viHoaDau(tenKhoa)}:" xuất hiện hai lần`);
      nv.daGap.add(tenKhoa);
      if (gt) nv.giaiThich.set(Number(gt[1]), k.giaTri);
      else if (k.khoa === 'văn bản') { nv.duLieu.van_ban.tieu_de = k.giaTri; trongVanBan = true; }
      else nv.khoa[k.khoa] = k.giaTri;
    } else {
      canhBao.push(`Nhiệm vụ ${nv.so}: bỏ qua dòng "${catNgan(d)}" (không bắt đầu bằng khóa nào).`);
    }
  }
  ketThucNhiemVu();

  if (bo.nhiem_vu.length === 0) loi.push('Chưa có nhiệm vụ nào (mỗi nhiệm vụ bắt đầu bằng dòng "Nhiệm vụ 1.", "Nhiệm vụ 2."…).');

  for (const l of kiemTraBo(bo)) {
    const dich = dichLoi(l);
    if (!loi.includes(dich)) loi.push(dich);
  }
  return { bo, loi, canh_bao: canhBao };
}

function viHoaDau(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function taoNhiemVu(so) {
  const loi = [];
  return {
    so,
    loi,
    them: (s) => loi.push(`Nhiệm vụ ${so}: ${s}`),
    demManh: { so: 0 },
    trang: [],
    doanTruocTrang: 0,
    daGap: new Set(),
    khoa: {},
    giaiThich: new Map(),
    duLieu: {
      id: `nv${so}`,
      van_ban: { tieu_de: '', tac_gia: '', doan: [] },
      yeu_cau: '',
    },
  };
}

/** Ghép các khóa đã đọc vào dữ liệu nhiệm vụ; trả lỗi cấu trúc. */
function hoanTatNhiemVu(nv) {
  const d = nv.duLieu;
  const soManh = nv.demManh.so;
  const kiemSo = (ds, tenKhoa) => ds.filter((n) => {
    if (n > soManh) { nv.them(`dòng "${tenKhoa}:" có số ${n} nhưng nhiệm vụ chỉ có ${soManh} mảnh [[...]]`); return false; }
    return true;
  });

  d.yeu_cau = nv.khoa['yêu cầu'] ?? '';
  if (!nv.daGap.has('văn bản')) nv.them('thiếu dòng "Văn bản:"');
  if (!nv.daGap.has('yêu cầu')) nv.them('thiếu dòng "Yêu cầu:"');
  if (!nv.daGap.has('đáp án')) nv.them('thiếu dòng "Đáp án:"');

  const tuKhoa = (nv.khoa['từ khóa'] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (tuKhoa.length) d.tu_khoa = tuKhoa;

  if (nv.trang.length) {
    if (nv.doanTruocTrang > 0) {
      nv.them(`có ${nv.doanTruocTrang} dòng văn bản nằm trước dòng "## <đồ vật>" đầu tiên — mỗi dòng phải thuộc một đồ vật`);
      // Gán tạm vào đồ vật đầu để không báo trùng lỗi "chưa thuộc trang nào".
      nv.trang[0].doan.unshift(...Array.from({ length: nv.doanTruocTrang }, (_, i) => i));
    }
    d.trang = nv.trang;
  }

  const batBuoc = kiemSo(docDanhSachSo(nv.khoa['đáp án'] ?? '', 'Đáp án', nv.them), 'Đáp án');
  const chapNhan = kiemSo(docDanhSachSo(nv.khoa['chấp nhận'] ?? '', 'Chấp nhận', nv.them), 'Chấp nhận');
  d.bang_chung = {
    bat_buoc: [...new Set(batBuoc)].map((n) => `m${n}`),
    chap_nhan: [...new Set(chapNhan)].map((n) => `m${n}`),
  };
  const toiThieu = (nv.khoa['tối thiểu'] ?? '').trim();
  if (toiThieu) {
    if (/^\d+$/.test(toiThieu)) d.bang_chung.toi_thieu = Number(toiThieu);
    else nv.them(`"Tối thiểu:" phải là một số (đang là "${toiThieu}")`);
  }

  d.phan_hoi = {};
  for (const [n, gt] of [...nv.giaiThich].sort((a, b) => a[0] - b[0])) {
    if (n > soManh) nv.them(`có "Giải thích ${n}:" nhưng nhiệm vụ chỉ có ${soManh} mảnh [[...]]`);
    else if (gt) d.phan_hoi[`m${n}`] = gt;
  }
  d.giai_thich_chung = nv.khoa['giải thích chung'] ?? '';
  return nv.loi;
}

/** Đổi lỗi kỹ thuật của kiemTraBo sang lời dễ hiểu cho người soạn Word. */
export function dichLoi(l) {
  let s = l.replace(/^nhiem_vu\[(\d+)\](?: \([^)]*\))?: /, (_, i) => `Nhiệm vụ ${Number(i) + 1}: `);
  const thay = [
    [/^Thiếu "id" của bộ$/, 'Thiếu dòng "Mã bộ:" (vd g01-ktt-bai1).'],
    [/mảnh nhiễu "m(\d+)" thiếu lời giải thích trong phan_hoi/, 'mảnh số $1 không thuộc Đáp án/Chấp nhận nên cần dòng "Giải thích $1:" (vì sao chi tiết này không phù hợp)'],
    [/từ khóa "([^"]+)" không có nguyên văn trong yeu_cau/, 'từ khóa "$1" không có nguyên văn trong dòng "Yêu cầu:"'],
    [/bang_chung\.bat_buoc phải có ít nhất một id/, 'dòng "Đáp án:" chưa có số mảnh nào'],
    [/cần ít nhất một mảnh nhiễu.*/, 'mọi mảnh [[...]] đều là đáp án — cần ít nhất một chi tiết nhiễu để con phải chọn lọc'],
    [/toi_thieu phải là số nguyên từ 1 đến (\d+)/, '"Tối thiểu:" phải từ 1 đến $1 (số mảnh trong Đáp án)'],
    [/"m(\d+)" vừa bắt buộc vừa chấp nhận/, 'mảnh số $1 vừa ở "Đáp án:" vừa ở "Chấp nhận:"'],
    [/thiếu "yeu_cau"/, 'dòng "Yêu cầu:" còn trống'],
    [/thiếu van_ban\.doan/, 'chưa có dòng văn bản nào giữa "Văn bản:" và "Yêu cầu:"'],
    [/trang\[(\d+)\] thiếu "ten" \(tên đồ vật\)/, (_, k) => `dòng "##" thứ ${Number(k) + 1} thiếu tên đồ vật`],
    [/đoạn (\d+) chưa thuộc trang nào/, (_, k) => `dòng văn bản thứ ${Number(k) + 1} chưa thuộc đồ vật "##" nào`],
    [/bằng chứng "m(\d+)" không có trong văn bản/, 'mảnh số $1 không có trong văn bản'],
  ];
  for (const [re, moi] of thay) s = s.replace(re, moi);
  return s.replace(/"m(\d+)"/g, 'mảnh số $1');
}

// ---------- Vỏ CLI ----------

async function chayCli(duongDan) {
  const { readFile, writeFile, mkdir } = await import('node:fs/promises');
  const { join, dirname, extname, resolve } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  if (!duongDan) {
    console.log('Cách dùng: node tools/word-sang-json.js <file.docx>');
    return 2;
  }
  let text;
  try {
    if (extname(duongDan).toLowerCase() === '.docx') {
      const mammoth = (await import('mammoth')).default;
      text = (await mammoth.extractRawText({ path: duongDan })).value;
    } else {
      text = await readFile(duongDan, 'utf8'); // .txt/.md: tiện thử nhanh
    }
  } catch (e) {
    console.log(`✗ Không đọc được "${duongDan}": ${e.message}`);
    return 1;
  }
  const { bo, loi, canh_bao: canhBao } = chuyenVanBanSangBo(text);
  for (const c of canhBao) console.log(`⚠ ${c}`);
  if (loi.length) {
    console.log(`✗ ${loi.length} lỗi, chưa ghi file:`);
    for (const l of loi) console.log(`   - ${l}`);
    return 1;
  }
  const ten = String(bo.id).replace(/[^\p{L}\p{N}_-]+/gu, '-');
  const goc = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const dich = join(goc, 'content', 'g01', `${ten}.json`);
  await mkdir(dirname(dich), { recursive: true });
  await writeFile(dich, JSON.stringify(bo, null, 2) + '\n', 'utf8');
  console.log(`✓ Đã ghi content/g01/${ten}.json (${bo.nhiem_vu.length} nhiệm vụ, trạng thái "nhap").`);
  return 0;
}

const laChayTrucTiep = typeof process !== 'undefined' && process.argv?.[1] &&
  import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href;
if (laChayTrucTiep) process.exitCode = await chayCli(process.argv[2]);
