// Service worker: cache toàn bộ vỏ app để chơi hoàn toàn không cần mạng sau lần mở đầu.
// Đổi PHIEN_BAN mỗi khi sửa bất kỳ file nào trong VO_APP → máy người dùng thấy nút "Cập nhật".
// Danh sách VO_APP được tools/dung-site.js đối chiếu với thư mục site/ (thiếu file là CI báo lỗi).
// Không cache nội dung thật: bài nạp nằm trong IndexedDB, không đi qua mạng.

const PHIEN_BAN = 'g01-2026-12-07-1';
const CACHE_VO = `vo-${PHIEN_BAN}`;
const CACHE_PHU = 'phu'; // bộ mẫu, danh sách bộ mẫu: lấy mạng trước, mất mạng thì dùng bản đã lưu

// Đường dẫn tương đối so với thư mục chứa sw.js (gốc web).
const VO_APP = [
  './',
  'index.html',
  'trang-chu.js',
  'trang-chu.css',
  'manifest.webmanifest',
  'shared/chung.css',
  'shared/doc-van-ban.js',
  'shared/giao-dien.js',
  'shared/kho-bo.js',
  'shared/luu-tru.js',
  'shared/nap-bai.js',
  'shared/nguon-bo.js',
  'shared/pwa.js',
  'g01/',
  'g01/index.html',
  'g01/g01.js',
  'g01/g01.css',
  'g01/theme.js',
  'assets/app/icon-192.png',
  'assets/app/icon-512.png',
  'assets/g01/tham-tu.webp',
  'vendor/mammoth.browser.min.js',
  'core/cham-bang-chung.js',
  'core/cham-tu-khoa.js',
  'core/kiem-tra-noi-dung.js',
  'core/van-ban.js',
  'core/word-sang-bo.js',
];

const GOC = new URL('./', self.location.href);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE_VO);
    await cache.addAll(VO_APP.map((p) => new Request(new URL(p, GOC), { cache: 'reload' })));
    // Lần cài đầu (chưa có bản cũ) thì dùng ngay; có bản cũ thì chờ người dùng bấm "Cập nhật".
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const ten of await caches.keys()) {
      if (ten.startsWith('vo-') && ten !== CACHE_VO) await caches.delete(ten);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'cap-nhat') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const yc = e.request;
  if (yc.method !== 'GET') return;
  const url = new URL(yc.url);
  if (url.origin !== GOC.origin || !url.pathname.startsWith(GOC.pathname)) return;
  const duoi = url.pathname.slice(GOC.pathname.length);

  if (duoi === 'api/bo' || duoi.startsWith('content/')) {
    e.respondWith(mangTruoc(yc));
  } else {
    e.respondWith(cacheTruoc(yc));
  }
});

async function cacheTruoc(yc) {
  // Trang HTML có ?nhap=1 vẫn khớp bản đã cache.
  const daCo = await caches.match(yc, { ignoreSearch: yc.mode === 'navigate', cacheName: CACHE_VO });
  if (daCo) return daCo;
  try {
    const res = await fetch(yc);
    if (res.ok) (await caches.open(CACHE_PHU)).put(yc, res.clone());
    return res;
  } catch {
    const phu = await caches.match(yc, { ignoreSearch: yc.mode === 'navigate' });
    return phu ?? new Response('Đang không có mạng và file này chưa được lưu.', {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function mangTruoc(yc) {
  try {
    const res = await fetch(yc);
    if (res.ok) (await caches.open(CACHE_PHU)).put(yc, res.clone());
    return res;
  } catch {
    const phu = await caches.match(yc, { cacheName: CACHE_PHU });
    return phu ?? new Response('[]', { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  }
}
