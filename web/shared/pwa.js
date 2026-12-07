// Đăng ký service worker (chạy offline) và hiện nút "Cập nhật" khi có bản mới.
import { h } from './giao-dien.js';

const URL_SW = new URL('../sw.js', import.meta.url);
const PHAM_VI = new URL('../', import.meta.url);

export function dangKyPwa() {
  if (!('serviceWorker' in navigator)) return;
  let nguoiDungBam = false;

  const hienNutCapNhat = (sw) => {
    if (document.getElementById('bang-cap-nhat')) return;
    document.body.append(h('div', { id: 'bang-cap-nhat', class: 'bang-cap-nhat', role: 'status' },
      h('span', {}, '🔄 Có bản mới của game.'),
      h('button', {
        type: 'button', class: 'nut-nho nut-chinh',
        onclick: () => { nguoiDungBam = true; sw.postMessage('cap-nhat'); },
      }, 'Cập nhật')));
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (nguoiDungBam) location.reload();
  });

  navigator.serviceWorker.register(URL_SW, { scope: PHAM_VI.pathname }).then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) hienNutCapNhat(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const moi = reg.installing;
      moi?.addEventListener('statechange', () => {
        if (moi.state === 'installed' && navigator.serviceWorker.controller) hienNutCapNhat(moi);
      });
    });
  }).catch((e) => console.warn('Không đăng ký được chế độ offline:', e.message));
}
