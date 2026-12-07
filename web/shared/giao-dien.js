// Tiện ích giao diện dùng chung: tạo phần tử, hộp xác nhận, báo lỗi toàn trang.

/** h('div', { class: 'x', onclick }, con...) — tạo phần tử gọn. */
export function h(the, thuocTinh = {}, ...con) {
  const el = document.createElement(the);
  for (const [k, v] of Object.entries(thuocTinh ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of con.flat(Infinity)) {
    if (c === undefined || c === null || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

/** Hộp xác nhận trong trang. Trả Promise<boolean>. */
export function hoiXacNhan(cauHoi, { dongY = 'Đồng ý', huy = 'Thôi' } = {}) {
  return new Promise((xong) => {
    const dong = (kq) => { mang.remove(); xong(kq); };
    const mang = h('div', { class: 'mang-hop-thoai', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'hop-thoai' },
        h('p', {}, cauHoi),
        h('div', { class: 'hang-nut' },
          h('button', { type: 'button', onclick: () => dong(false) }, huy),
          h('button', { type: 'button', class: 'nut-chinh', onclick: () => dong(true) }, dongY))));
    document.body.append(mang);
    mang.querySelector('.nut-chinh').focus();
  });
}

/** Hiện lỗi chưa bắt được thành khung dễ hiểu thay vì trắng trang. */
export function batLoiToanTrang() {
  const hien = (thongDiep) => {
    console.error(thongDiep);
    if (document.getElementById('loi-toan-trang')) return;
    document.body.prepend(h('div', { id: 'loi-toan-trang', class: 'thong-bao-loi khung', role: 'alert' },
      h('strong', {}, 'Có lỗi xảy ra. '),
      'Hãy tải lại trang. Nếu vẫn lỗi, báo cho người soạn bài kèm dòng sau: ',
      h('div', { class: 'nho' }, String(thongDiep)),
      h('button', { type: 'button', class: 'nut-nho', onclick: () => location.reload() }, 'Tải lại')));
  };
  window.addEventListener('error', (e) => hien(e.message || e.error));
  window.addEventListener('unhandledrejection', (e) => hien(e.reason?.message ?? e.reason));
}

/** Đọc ?nhap=1 */
export function cheDoNhap() {
  return new URLSearchParams(location.search).get('nhap') === '1';
}
