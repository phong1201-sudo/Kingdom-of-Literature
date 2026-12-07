#!/usr/bin/env node
// Server tĩnh để chạy thử trên máy tính và điện thoại cùng wifi. Chỉ dùng node:http.
// Cấu trúc phục vụ giống GitHub Pages: / = web/, /core/ = core/, /content/_mau/ = content/_mau/.
// Chạy: npm run chay  (cổng mặc định 5173; đổi bằng biến môi trường PORT hoặc tham số --port 8080)
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { join, extname, relative, sep, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kiemTraBo } from '../core/kiem-tra-noi-dung.js';

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const THU_MUC_CONTENT = join(GOC, 'content');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};

// Tiền tố URL → thư mục trên đĩa. Tiền tố dài xét trước.
const ANH_XA = [
  ['/content/_mau/', join(GOC, 'content', '_mau')],
  ['/core/', join(GOC, 'core')],
  ['/', join(GOC, 'web')],
];

/** Đổi đường dẫn URL thành file trên đĩa; trả null nếu không thuộc vùng được phục vụ hoặc có "..". */
export function timFile(duongDanUrl) {
  let p;
  try {
    p = decodeURIComponent(duongDanUrl.split('?')[0]);
  } catch {
    return null;
  }
  if (p.includes('\0') || p.split(/[\\/]/).includes('..')) return null;
  for (const [tienTo, thuMuc] of ANH_XA) {
    if (!p.startsWith(tienTo)) continue;
    let duoi = p.slice(tienTo.length);
    if (duoi === '' || duoi.endsWith('/')) duoi += 'index.html';
    const file = resolve(thuMuc, duoi);
    // Chặn lần nữa sau khi resolve, phòng ký tự lạ.
    if (file !== thuMuc && !file.startsWith(thuMuc + sep)) return null;
    return file;
  }
  return null;
}

async function lietKeJson(thuMuc) {
  let ten;
  try {
    ten = await readdir(thuMuc);
  } catch {
    return [];
  }
  const ketQua = [];
  for (const t of ten) {
    const p = join(thuMuc, t);
    const s = await stat(p);
    if (s.isDirectory()) ketQua.push(...(await lietKeJson(p)));
    else if (t.endsWith('.json')) ketQua.push(p);
  }
  return ketQua;
}

/**
 * Danh sách bộ cho một game. Mặc định chỉ bộ "da_doi_chieu"; nhap=true thêm bản nháp và bộ mẫu.
 * File lỗi bị bỏ qua và in lỗi ra console.
 */
export async function danhSachBo(game, nhap) {
  const ketQua = [];
  for (const f of await lietKeJson(THU_MUC_CONTENT)) {
    const tuongDoi = relative(THU_MUC_CONTENT, f).split(sep);
    const laMau = tuongDoi[0] === '_mau';
    let bo;
    try {
      bo = JSON.parse(await readFile(f, 'utf8'));
    } catch (e) {
      console.error(`✗ content/${tuongDoi.join('/')}: JSON hỏng — ${e.message}`);
      continue;
    }
    const loi = kiemTraBo(bo, { laMau });
    if (loi.length) {
      console.error(`✗ content/${tuongDoi.join('/')}: ${loi.length} lỗi, bỏ qua\n   - ${loi.join('\n   - ')}`);
      continue;
    }
    if (game && bo.game !== game) continue;
    if (!nhap && (laMau || bo.trang_thai !== 'da_doi_chieu')) continue;
    ketQua.push({
      id: bo.id,
      game: bo.game,
      tieu_de: bo.tieu_de ?? bo.id,
      trang_thai: bo.trang_thai,
      so_nhiem_vu: bo.nhiem_vu.length,
      // Tương đối so với gốc web, không có "/" đầu: chạy được cả ở thư mục con của GitHub Pages.
      duong_dan: `content/${tuongDoi.join('/')}`,
    });
  }
  return ketQua;
}

function gui(res, ma, kieu, noiDung) {
  res.writeHead(ma, { 'Content-Type': kieu, 'Cache-Control': 'no-cache' });
  res.end(noiDung);
}

export function taoServer() {
  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return gui(res, 405, MIME['.txt'], 'Chỉ hỗ trợ GET');
      }
      if (url.pathname === '/api/bo') {
        const ds = await danhSachBo(url.searchParams.get('game'), url.searchParams.get('nhap') === '1');
        return gui(res, 200, MIME['.json'], JSON.stringify(ds));
      }
      // Giống file tĩnh mà tools/dung-site.js sinh cho GitHub Pages: giao diện đọc cùng một đường dẫn ở cả hai nơi.
      if (url.pathname === '/content/_mau/danh-sach.json') {
        const ds = (await danhSachBo(null, true)).filter((b) => b.duong_dan.startsWith('content/_mau/'));
        return gui(res, 200, MIME['.json'], JSON.stringify(ds));
      }
      // Bộ ngoài _mau/ (nội dung thật, chỉ có trên máy này): server chạy thử phục vụ file .json
      // để /api/bo trả về dùng được. GitHub Pages không bao giờ có thư mục này.
      const laContentKhac = url.pathname.startsWith('/content/') && !url.pathname.startsWith('/content/_mau/');
      const file = laContentKhac
        ? (url.pathname.endsWith('.json') ? timFileContent(url.pathname) : null)
        : timFile(url.pathname);
      if (!file) return gui(res, 404, MIME['.txt'], 'Không tìm thấy');
      let s;
      try {
        s = await stat(file);
      } catch {
        return gui(res, 404, MIME['.txt'], 'Không tìm thấy');
      }
      if (s.isDirectory()) {
        res.writeHead(301, { Location: url.pathname + '/' });
        return res.end();
      }
      const kieu = MIME[extname(file).toLowerCase()] ?? 'application/octet-stream';
      return gui(res, 200, kieu, req.method === 'HEAD' ? undefined : await readFile(file));
    } catch (e) {
      console.error(e);
      return gui(res, 500, MIME['.txt'], 'Lỗi server');
    }
  });
}

function timFileContent(duongDanUrl) {
  let p;
  try {
    p = decodeURIComponent(duongDanUrl);
  } catch {
    return null;
  }
  if (p.includes('\0') || p.split(/[\\/]/).includes('..')) return null;
  const file = resolve(THU_MUC_CONTENT, p.slice('/content/'.length));
  return file.startsWith(THU_MUC_CONTENT + sep) ? file : null;
}

function diaChiLan() {
  return Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
}

const laChayTrucTiep = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (laChayTrucTiep) {
  const iThamSo = process.argv.indexOf('--port');
  const cong = Number(iThamSo > 0 ? process.argv[iThamSo + 1] : process.env.PORT) || 5173;
  taoServer().listen(cong, () => {
    console.log(`Đang chạy thử Vương Quốc Ngôn Từ:`);
    console.log(`  Máy này:   http://localhost:${cong}/`);
    for (const ip of diaChiLan()) console.log(`  Điện thoại (cùng wifi): http://${ip}:${cong}/`);
    console.log(`  Bản nháp + bộ mẫu: thêm ?nhap=1 vào cuối địa chỉ trang game.`);
    console.log(`Dừng: Ctrl+C`);
  });
}
