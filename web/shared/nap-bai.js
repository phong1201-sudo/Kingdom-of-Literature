// Đọc file người dùng chọn (.docx hoặc .json) thành bộ bài, ngay trên máy. Không gửi file đi đâu.
import { chuyenVanBanSangBo } from '../core/word-sang-bo.js';
import { kiemTraBo } from '../core/kiem-tra-noi-dung.js';

const CO_TOI_DA = 10 * 1024 * 1024; // 10 MB
const URL_MAMMOTH = new URL('../vendor/mammoth.browser.min.js', import.meta.url);
const GAME_DA_CO = ['G01'];

let huaMammoth = null;

/** Nạp mammoth.browser.min.js (UMD, gắn vào window.mammoth) khi cần lần đầu. */
function napMammoth() {
  if (globalThis.mammoth) return Promise.resolve(globalThis.mammoth);
  if (huaMammoth) return huaMammoth;
  huaMammoth = new Promise((xong, loi) => {
    const s = document.createElement('script');
    s.src = URL_MAMMOTH.href;
    s.onload = () => (globalThis.mammoth ? xong(globalThis.mammoth) : loi(new Error('Không khởi động được bộ đọc Word.')));
    s.onerror = () => loi(new Error('Không tải được bộ đọc Word. Mở game một lần khi có mạng rồi thử lại.'));
    document.head.append(s);
  });
  huaMammoth.catch(() => { huaMammoth = null; });
  return huaMammoth;
}

const dichTienTo = (l) => l.replace(/^nhiem_vu\[(\d+)\](?: \([^)]*\))?: /, (_, i) => `Nhiệm vụ ${Number(i) + 1}: `);

/**
 * @param {File} file
 * @returns {Promise<{ bo: object|null, loi: string[], canh_bao: string[] }>}
 */
export async function docFileBo(file) {
  const ten = file?.name ?? '';
  const duoi = ten.toLowerCase().split('.').pop();
  if (!file) return { bo: null, loi: ['Chưa chọn file.'], canh_bao: [] };
  if (file.size > CO_TOI_DA) return { bo: null, loi: [`File "${ten}" quá lớn (trên 10 MB).`], canh_bao: [] };

  let kq;
  if (duoi === 'docx') {
    let text;
    try {
      const mammoth = await napMammoth();
      text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
    } catch (e) {
      return { bo: null, loi: [`Không đọc được file Word "${ten}": ${e.message}`], canh_bao: [] };
    }
    kq = chuyenVanBanSangBo(text);
  } else if (duoi === 'json') {
    let bo;
    try {
      bo = JSON.parse(await file.text());
    } catch (e) {
      return { bo: null, loi: [`File "${ten}" không phải JSON hợp lệ: ${e.message}`], canh_bao: [] };
    }
    kq = { bo, loi: kiemTraBo(bo).map(dichTienTo), canh_bao: [] };
  } else {
    return { bo: null, loi: [`Chỉ nhận file .docx (Word) hoặc .json — "${ten}" không phải.`], canh_bao: [] };
  }

  if (kq.bo && kq.bo.game && !GAME_DA_CO.includes(kq.bo.game)) {
    kq.canh_bao.push(`Bộ này thuộc game ${kq.bo.game}, game đó chưa có nên tạm chưa chơi được.`);
  }
  return kq;
}
