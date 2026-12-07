// Kho bộ bài trên máy (IndexedDB). Nội dung thật chỉ nằm ở đây, không gửi đi đâu.
// CSDL "nguvan", kho "bo", khóa = Mã bộ (bo.id). Mỗi bản ghi: { id, bo, luc_nap }.

const TEN_CSDL = 'nguvan';
const PHIEN_BAN_CSDL = 1;
const KHO = 'bo';

let hua = null;

function moCsdl() {
  if (hua) return hua;
  hua = new Promise((xong, loi) => {
    if (!('indexedDB' in globalThis)) return loi(new Error('Trình duyệt này không có bộ nhớ IndexedDB.'));
    const yc = indexedDB.open(TEN_CSDL, PHIEN_BAN_CSDL);
    yc.onupgradeneeded = () => {
      const db = yc.result;
      if (!db.objectStoreNames.contains(KHO)) db.createObjectStore(KHO, { keyPath: 'id' });
    };
    yc.onsuccess = () => xong(yc.result);
    yc.onerror = () => loi(yc.error ?? new Error('Không mở được bộ nhớ trên máy.'));
    yc.onblocked = () => loi(new Error('Bộ nhớ đang bị một tab khác giữ. Đóng các tab khác của game rồi thử lại.'));
  });
  hua.catch(() => { hua = null; });
  return hua;
}

async function giaoDich(cheDo, lam) {
  const db = await moCsdl();
  return new Promise((xong, loi) => {
    const tx = db.transaction(KHO, cheDo);
    const kho = tx.objectStore(KHO);
    let ketQua;
    const yc = lam(kho);
    if (yc) yc.onsuccess = () => { ketQua = yc.result; };
    tx.oncomplete = () => xong(ketQua);
    tx.onerror = () => loi(tx.error ?? new Error('Lỗi bộ nhớ trên máy.'));
    tx.onabort = () => loi(tx.error ?? new Error('Bộ nhớ trên máy bị đầy hoặc bị chặn.'));
  });
}

/** @returns {Promise<Array<{id, bo, luc_nap}>>} */
export function layTatCaBo() {
  return giaoDich('readonly', (kho) => kho.getAll()).then((ds) => ds ?? []);
}

/** @returns {Promise<{id, bo, luc_nap}|undefined>} */
export function layBo(id) {
  return giaoDich('readonly', (kho) => kho.get(id));
}

export function luuBo(bo) {
  return giaoDich('readwrite', (kho) => kho.put({ id: bo.id, bo, luc_nap: new Date().toISOString() }));
}

export function xoaBo(id) {
  return giaoDich('readwrite', (kho) => kho.delete(id));
}
