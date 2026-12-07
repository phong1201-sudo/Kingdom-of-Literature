// Dựng văn bản theo lược đồ "đoạn / mảnh" (docs/01_KIEN_TRUC.md §3.1) thành DOM.
// Chuỗi → chữ thường; mảnh → <span class="manh" data-id> chạm được, trông như chữ thường.
// Dùng lại cho G02–G06. Không chứa nội dung học tập nào.
import { laManh } from '../core/van-ban.js';

/**
 * @param {object} vanBan  { doan: [...] }
 * @param {object} [tuyChon]
 * @param {number[]} [tuyChon.chiSoDoan]  chỉ dựng các đoạn này (mặc định: tất cả)
 * @param {Set<string>} [tuyChon.daChon]  id mảnh đang được gạch
 * @param {(id: string) => void} [tuyChon.khiChamManh]
 * @returns {HTMLElement} <div class="van-ban">
 */
export function dungVanBan(vanBan, { chiSoDoan, daChon = new Set(), khiChamManh } = {}) {
  const goc = document.createElement('div');
  goc.className = 'van-ban';
  const cacDoan = vanBan?.doan ?? [];
  const chiSo = chiSoDoan ?? cacDoan.map((_, i) => i);
  for (const i of chiSo) {
    const doan = cacDoan[i];
    if (!Array.isArray(doan)) continue;
    const p = document.createElement('p');
    p.dataset.doan = String(i);
    for (const pt of doan) {
      if (laManh(pt)) {
        const s = document.createElement('span');
        s.className = 'manh';
        s.dataset.id = pt.id;
        s.textContent = pt.t;
        if (daChon.has(pt.id)) s.classList.add('da-gach');
        p.append(s);
      } else if (typeof pt === 'string') {
        p.append(pt);
      }
    }
    goc.append(p);
  }
  if (khiChamManh) {
    goc.addEventListener('click', (e) => {
      const s = e.target.closest?.('.manh');
      if (s && goc.contains(s)) khiChamManh(s.dataset.id);
    });
  }
  return goc;
}

/** Cập nhật dấu gạch của mọi mảnh trong `goc` theo `daChon`, không dựng lại. */
export function capNhatGach(goc, daChon) {
  for (const s of goc.querySelectorAll('.manh')) {
    s.classList.toggle('da-gach', daChon.has(s.dataset.id));
  }
}
