#!/usr/bin/env node
// Dựng thư mục site/ để đưa lên GitHub Pages (chạy trong .github/workflows/pages.yml, chạy tay cũng được):
//   site/            = nội dung web/
//   site/core/       = core/
//   site/content/_mau/ = content/_mau/ (+ danh-sach.json thay cho /api/bo)
// KHÔNG đưa thư mục content/ nào khác. Kiểm tra danh sách VO_APP trong web/sw.js khớp với các file thật.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kiemTraBo } from '../core/kiem-tra-noi-dung.js';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(GOC, 'site');
const loi = [];

rmSync(SITE, { recursive: true, force: true });
mkdirSync(SITE, { recursive: true });
cpSync(join(GOC, 'web'), SITE, { recursive: true });
cpSync(join(GOC, 'core'), join(SITE, 'core'), { recursive: true });
cpSync(join(GOC, 'content', '_mau'), join(SITE, 'content', '_mau'), { recursive: true });
writeFileSync(join(SITE, '.nojekyll'), '');

// Danh sách bộ mẫu (GitHub Pages không có /api/bo).
const thuMucMau = join(SITE, 'content', '_mau');
const danhSach = [];
for (const ten of readdirSync(thuMucMau).filter((t) => t.endsWith('.json')).sort()) {
  const bo = JSON.parse(readFileSync(join(thuMucMau, ten), 'utf8'));
  const l = kiemTraBo(bo, { laMau: true });
  if (l.length) { loi.push(`content/_mau/${ten}: ${l.join('; ')}`); continue; }
  danhSach.push({ id: bo.id, game: bo.game, tieu_de: bo.tieu_de ?? bo.id, trang_thai: bo.trang_thai, so_nhiem_vu: bo.nhiem_vu.length, duong_dan: `content/_mau/${ten}` });
}
writeFileSync(join(thuMucMau, 'danh-sach.json'), JSON.stringify(danhSach, null, 2) + '\n');

// Chặn rò nội dung thật: trong site/content chỉ được có _mau/.
for (const ten of readdirSync(join(SITE, 'content'))) {
  if (ten !== '_mau') loi.push(`site/content/${ten} không được phép (chỉ _mau/)`);
}
function lietKe(thuMuc) {
  return readdirSync(thuMuc).flatMap((t) => {
    const p = join(thuMuc, t);
    return statSync(p).isDirectory() ? lietKe(p) : [p];
  });
}
const tatCa = lietKe(SITE).map((p) => relative(SITE, p).split(sep).join('/'));
for (const f of tatCa) if (f.toLowerCase().endsWith('.docx')) loi.push(`site/${f}: không được đưa file Word lên`);

// Đối chiếu VO_APP của service worker với file thật.
const sw = readFileSync(join(SITE, 'sw.js'), 'utf8');
const khoi = /const VO_APP = \[([\s\S]*?)\];/.exec(sw);
if (!khoi) loi.push('Không đọc được VO_APP trong web/sw.js');
const voApp = khoi ? [...khoi[1].matchAll(/'([^']*)'/g)].map((m) => m[1]) : [];
for (const p of voApp) {
  const f = p === './' ? 'index.html' : p.endsWith('/') ? `${p}index.html` : p;
  if (!existsSync(join(SITE, f))) loi.push(`sw.js cache "${p}" nhưng file không có`);
}
// Mọi file vỏ app (không phải bộ mẫu, giấy phép, chính sw.js) phải nằm trong VO_APP để chạy offline.
const BO_QUA = (f) => f === 'sw.js' || f === '.nojekyll' || f.startsWith('content/') || /LICENSE/i.test(f);
for (const f of tatCa) {
  if (!BO_QUA(f) && !voApp.includes(f)) loi.push(`${f} chưa có trong VO_APP của web/sw.js (sẽ không chạy được offline)`);
}

if (loi.length) {
  console.log(`✗ ${loi.length} lỗi khi dựng site/:`);
  for (const l of loi) console.log(`   - ${l}`);
  process.exit(1);
}
console.log(`✓ Đã dựng site/ (${tatCa.length + 1} file, ${danhSach.length} bộ mẫu, VO_APP ${voApp.length} mục).`);
