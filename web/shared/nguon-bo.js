// Lấy danh sách bộ nhiệm vụ và tải một bộ. Không chứa nội dung học tập.
import { kiemTraBo } from '../core/kiem-tra-noi-dung.js';

/** Gốc web (thư mục web/ khi chạy thử, gốc site trên GitHub Pages). */
export const GOC_WEB = new URL('../', import.meta.url);

/**
 * Danh sách bộ trên server chạy thử (/api/bo).
 * @returns {Promise<Array<{id, tieu_de, trang_thai, so_nhiem_vu, duong_dan}>>}
 */
export async function danhSachBoServer(game, nhap) {
  const url = new URL(`api/bo?game=${encodeURIComponent(game)}&nhap=${nhap ? 1 : 0}`, GOC_WEB);
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Không lấy được danh sách bộ (mã ${res.status})`);
  const ds = await res.json();
  if (!Array.isArray(ds)) throw new Error('Danh sách bộ không đúng dạng');
  return ds;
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
