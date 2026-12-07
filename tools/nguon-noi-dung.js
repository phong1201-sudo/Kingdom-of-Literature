#!/usr/bin/env node
// Sinh docs/CONTENT_PROVENANCE.md từ trường `nguon` của mọi bộ trong content/. Không soạn tay file đó.
// Chạy: npm run nguon
// Chỉ ghi siêu dữ liệu nguồn (mã bộ, bộ sách, bài, trang, người đối chiếu) — không chép văn bản hay đáp án.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..');
const THU_MUC = join(GOC, 'content');
const DICH = join(GOC, 'docs', 'CONTENT_PROVENANCE.md');

function lietKe(thuMuc) {
  return readdirSync(thuMuc).sort().flatMap((ten) => {
    const p = join(thuMuc, ten);
    if (statSync(p).isDirectory()) return lietKe(p);
    return ten.endsWith('.json') ? [p] : [];
  });
}

// Ô bảng Markdown: bỏ xuống dòng và dấu | để không vỡ bảng.
const o = (v) => String(v ?? '').replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim() || '—';

const hang = [];
for (const f of lietKe(THU_MUC)) {
  const tep = relative(THU_MUC, f).split(sep).join('/');
  let bo;
  try {
    bo = JSON.parse(readFileSync(f, 'utf8'));
  } catch (e) {
    hang.push(`| ${o(tep)} | JSON hỏng | — | — | — | — | — |`);
    continue;
  }
  const n = bo?.nguon ?? {};
  const laMau = tep.startsWith('_mau/');
  const trangThai = laMau ? `${o(bo?.trang_thai)} (bộ mẫu kỹ thuật)` : o(bo?.trang_thai);
  hang.push(`| ${o(bo?.id ?? tep)} | ${trangThai} | ${o(n.bo_sach)} | ${o(n.bai)} | ${o(n.trang)} | ${o(n.doi_chieu_boi)} | ${o(n.ngay_doi_chieu)} |`);
}

const noiDung = `# Nguồn nội dung

> **Sinh tự động** bởi \`tools/nguon-noi-dung.js\` (\`npm run nguon\`) từ trường \`nguon\` của mọi bộ trong \`content/\`. Không sửa tay.
> Bộ ngoài \`content/_mau/\` chỉ có trên máy người soạn (bị \`.gitignore\` chặn), nên bảng trên GitHub có thể chỉ còn bộ mẫu.

| Mã bộ | Trạng thái | Bộ sách | Bài | Trang | Người đối chiếu | Ngày đối chiếu |
|---|---|---|---|---|---|---|
${hang.join('\n')}
`;

writeFileSync(DICH, noiDung, 'utf8');
console.log(`✓ Đã ghi docs/CONTENT_PROVENANCE.md (${hang.length} bộ).`);
