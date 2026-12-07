// Lấy danh sách bộ nhiệm vụ và tải một bộ. Không chứa nội dung học tập.
// Hai nguồn: bộ nạp trên máy (IndexedDB, luôn hiện) và bộ mẫu content/_mau/ (chỉ khi ?nhap=1).
import { kiemTraBo } from '../core/kiem-tra-noi-dung.js';
import { layTatCaBo, layBo } from './kho-bo.js';

/** Gốc web (thư mục web/ khi chạy thử, gốc site trên GitHub Pages). */
export const GOC_WEB = new URL('../', import.meta.url);

async function docDanhSach(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`mã ${res.status}`);
  const ds = await res.json();
  if (!Array.isArray(ds)) throw new Error('không đúng dạng');
  return ds;
}

/**
 * Bộ mẫu trong content/_mau/ của một game, đọc từ content/_mau/danh-sach.json:
 * GitHub Pages có file tĩnh do tools/dung-site.js sinh; server chạy thử sinh file này từ cùng hàm với /api/bo.
 * Dự phòng: /api/bo.
 */
export async function danhSachBoMau(game) {
  let ds;
  try {
    ds = await docDanhSach(new URL('content/_mau/danh-sach.json', GOC_WEB));
  } catch {
    try {
      ds = await docDanhSach(new URL(`api/bo?game=${encodeURIComponent(game)}&nhap=1`, GOC_WEB));
    } catch {
      return [];
    }
  }
  return ds.filter((b) => b && b.game !== undefined ? b.game === game : true)
    .filter((b) => String(b?.duong_dan ?? '').startsWith('content/_mau/'));
}

/** Bộ đã nạp trên máy của một game (tóm tắt để hiện danh sách). */
export async function danhSachBoTrenMay(game) {
  return (await layTatCaBo())
    .filter((r) => r.bo?.game === game)
    .map((r) => ({
      id: r.id,
      tieu_de: r.bo.tieu_de || r.id,
      trang_thai: r.bo.trang_thai,
      so_nhiem_vu: Array.isArray(r.bo.nhiem_vu) ? r.bo.nhiem_vu.length : 0,
      luc_nap: r.luc_nap,
    }));
}

/** Lấy một bộ trên máy và kiểm tra lại. Không ném lỗi: trả { bo, loi }. */
export async function taiBoTrenMay(id) {
  try {
    const r = await layBo(id);
    if (!r) return { bo: null, loi: ['Bộ này không còn trên máy (có thể đã bị xóa).'] };
    return { bo: r.bo, loi: kiemTraBo(r.bo) };
  } catch (e) {
    return { bo: null, loi: [`Không đọc được bộ nhớ trên máy: ${e.message}`] };
  }
}

/**
 * Tải và kiểm tra một bộ từ đường dẫn (tương đối so với gốc web).
 * Không ném lỗi: trả { bo, loi } với loi là danh sách câu tiếng Việt.
 */
export async function taiBo(duongDan) {
  let res;
  try {
    res = await fetch(new URL(duongDan, GOC_WEB), { cache: 'no-store' });
  } catch {
    return { bo: null, loi: ['Không tải được file bộ bài (mất mạng hoặc server đã tắt).'] };
  }
  if (!res.ok) return { bo: null, loi: [`Không tìm thấy file bộ bài (mã ${res.status}).`] };
  let bo;
  try {
    bo = JSON.parse(await res.text());
  } catch (e) {
    return { bo: null, loi: [`File bộ bài bị hỏng, không đọc được JSON: ${e.message}`] };
  }
  return { bo, loi: kiemTraBo(bo, { laMau: String(duongDan).includes('_mau/') }) };
}
