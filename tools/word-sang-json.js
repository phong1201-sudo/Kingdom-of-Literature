#!/usr/bin/env node
// Vỏ CLI: đọc .docx bằng mammoth rồi gọi core/word-sang-bo.js (cùng hàm với nút "Nạp bài" trên điện thoại).
// Chạy: node tools/word-sang-json.js <file.docx>   → ghi content/g01/<Mã bộ>.json (thư mục bị .gitignore chặn)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import mammoth from 'mammoth';
import { chuyenVanBanSangBo } from '../core/word-sang-bo.js';

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function chay(duongDan) {
  if (!duongDan) {
    console.log('Cách dùng: node tools/word-sang-json.js <file.docx>');
    return 2;
  }
  let text;
  try {
    text = extname(duongDan).toLowerCase() === '.docx'
      ? (await mammoth.extractRawText({ path: duongDan })).value
      : await readFile(duongDan, 'utf8'); // .txt/.md: tiện thử nhanh
  } catch (e) {
    console.log(`✗ Không đọc được "${duongDan}": ${e.message}`);
    return 1;
  }
  const { bo, loi, canh_bao: canhBao } = chuyenVanBanSangBo(text);
  for (const c of canhBao) console.log(`⚠ ${c}`);
  if (loi.length) {
    console.log(`✗ ${loi.length} lỗi, chưa ghi file:`);
    for (const l of loi) console.log(`   - ${l}`);
    return 1;
  }
  const ten = String(bo.id).replace(/[^\p{L}\p{N}_-]+/gu, '-');
  const dich = join(GOC, 'content', 'g01', `${ten}.json`);
  await mkdir(dirname(dich), { recursive: true });
  await writeFile(dich, JSON.stringify(bo, null, 2) + '\n', 'utf8');
  console.log(`✓ Đã ghi content/g01/${ten}.json (${bo.nhiem_vu.length} nhiệm vụ, trạng thái "nhap").`);
  return 0;
}

process.exitCode = await chay(process.argv[2]);
