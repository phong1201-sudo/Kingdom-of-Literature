import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chuyenVanBanSangBo } from '../tools/word-sang-json.js';

// Lấy ví dụ G01 trong docs/MAU_NHAP_LIEU.md (khối ``` đầu tiên), bỏ phần "Nhiệm vụ 2. ..." để trống.
const md = readFileSync(new URL('../docs/MAU_NHAP_LIEU.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const viDu = md.split('```')[1].replace(/^\n/, '').split(/\nNhiệm vụ 2\./)[0];

const coLoi = (loi, doan) => assert.ok(loi.some((l) => l.includes(doan)), `không thấy lỗi chứa "${doan}" trong:\n${loi.join('\n')}`);
const sua = (tu, sang) => {
  assert.ok(viDu.includes(tu), `ví dụ không còn chứa "${tu}"`);
  return viDu.replace(tu, sang);
};

test('ví dụ trong MAU_NHAP_LIEU.md chuyển đúng, không lỗi', () => {
  const { bo, loi } = chuyenVanBanSangBo(viDu);
  assert.deepEqual(loi, []);
  assert.equal(bo.id, 'g01-ktt-bai1');
  assert.equal(bo.game, 'G01');
  assert.equal(bo.trang_thai, 'nhap');
  assert.equal(bo.tieu_de, 'Bài 1 — <tên bài>');
  assert.deepEqual(bo.nguon, {
    bo_sach: 'Kết nối tri thức', lop: 8, tap: 1, bai: 'Bài 1', trang: '12–14',
    tai_lieu_khac: '', doi_chieu_boi: '', ngay_doi_chieu: '',
  });
  assert.equal(bo.nhiem_vu.length, 1);
  const nv = bo.nhiem_vu[0];
  assert.equal(nv.id, 'nv1');
  assert.equal(nv.van_ban.tieu_de, '<tiêu đề văn bản hoặc đoạn trích>');
  assert.deepEqual(nv.van_ban.doan, [
    ['Trời vừa hửng, ', { id: 'm1', t: 'bà đã quẩy gánh rau ra chợ' }, '. Con đường đất còn ướt sương, ', { id: 'm2', t: 'hai bên là ruộng lúa' }, '.'],
    ['Đến chợ, ', { id: 'm3', t: 'bà xếp từng bó rau thật ngay ngắn' }, ', ', { id: 'm4', t: 'vẩy nước cho lá khỏi héo' }, '.'],
  ]);
  assert.deepEqual(nv.trang, [{ ten: 'Con đường', doan: [0] }, { ten: 'Sạp rau', doan: [1] }]);
  assert.equal(nv.yeu_cau, 'Tìm những chi tiết cho thấy bà là người chăm chỉ, cẩn thận.');
  assert.deepEqual(nv.tu_khoa, ['chăm chỉ', 'cẩn thận']);
  assert.deepEqual(nv.bang_chung, { bat_buoc: ['m1', 'm3', 'm4'], chap_nhan: [] });
  assert.equal(nv.phan_hoi.m2, 'Đây là cảnh vật, không nói về bà.');
  assert.equal(Object.keys(nv.phan_hoi).length, 4);
  assert.equal(nv.giai_thich_chung, 'Chỉ chọn chi tiết về việc làm của bà thể hiện đúng hai phẩm chất.');
});

test('dòng trống xen giữa (như mammoth trả về) không đổi kết quả', () => {
  const thuong = chuyenVanBanSangBo(viDu);
  const gian = chuyenVanBanSangBo(viDu.split('\n').join('\n\n'));
  assert.deepEqual(gian, thuong);
});

test('ngoặc vuông đơn [...] giữ nguyên, không thành mảnh', () => {
  const { bo, loi } = chuyenVanBanSangBo(sua('Đến chợ, [[bà', 'Đến chợ [...], [[bà'));
  assert.deepEqual(loi, []);
  assert.equal(bo.nhiem_vu[0].van_ban.doan[1][0], 'Đến chợ [...], ');
});

test('thiếu "Giải thích n" của mảnh nhiễu → lỗi kèm số nhiệm vụ', () => {
  const { loi } = chuyenVanBanSangBo(sua('Giải thích 2: Đây là cảnh vật, không nói về bà.\n', ''));
  coLoi(loi, 'Nhiệm vụ 1');
  coLoi(loi, '"Giải thích 2:"');
});

test('số đáp án vượt số mảnh → lỗi', () => {
  const { loi } = chuyenVanBanSangBo(sua('Đáp án: 1, 3, 4', 'Đáp án: 1, 3, 9'));
  coLoi(loi, 'Nhiệm vụ 1: dòng "Đáp án:" có số 9 nhưng nhiệm vụ chỉ có 4 mảnh');
});

test('từ khóa không có trong đề → lỗi', () => {
  const { loi } = chuyenVanBanSangBo(sua('Từ khóa: chăm chỉ, cẩn thận', 'Từ khóa: chăm chỉ, dũng cảm'));
  coLoi(loi, 'Nhiệm vụ 1: từ khóa "dũng cảm" không có nguyên văn trong dòng "Yêu cầu:"');
});

test('dòng trước "Bộ:" bị bỏ qua; dòng lạ ngoài Văn bản chỉ là cảnh báo', () => {
  const { loi, canh_bao: cb } = chuyenVanBanSangBo(`Ghi chú riêng: lớp 8A\nbất kỳ\n${viDu}\nGhi chú biên soạn\nđể sau`);
  assert.deepEqual(loi, []);
  assert.equal(cb.length, 2);
  assert.match(cb[0], /Ghi chú biên soạn/);
});

test('không có dòng Bộ: hoặc không có nhiệm vụ → lỗi rõ ràng', () => {
  coLoi(chuyenVanBanSangBo('xin chào').loi, 'Không thấy dòng "Bộ:"');
  coLoi(chuyenVanBanSangBo('Bộ: X\nMã bộ: x').loi, 'Chưa có nhiệm vụ nào');
});

test('[[ chưa khép, thiếu Mã bộ, Tối thiểu không phải số → lỗi', () => {
  let t = sua('[[vẩy nước cho lá khỏi héo]]', '[[vẩy nước cho lá khỏi héo');
  coLoi(chuyenVanBanSangBo(t).loi, 'chưa khép');
  t = sua('Mã bộ: g01-ktt-bai1\n', '');
  coLoi(chuyenVanBanSangBo(t).loi, 'Thiếu dòng "Mã bộ:"');
  t = sua('Tối thiểu:', 'Tối thiểu: hai');
  coLoi(chuyenVanBanSangBo(t).loi, '"Tối thiểu:" phải là một số');
});

test('không có dòng ## thì không có trang (đọc thẳng toàn văn)', () => {
  const t = viDu.replace('## Con đường\n', '').replace('## Sạp rau\n', '');
  const { bo, loi } = chuyenVanBanSangBo(t);
  assert.deepEqual(loi, []);
  assert.equal(bo.nhiem_vu[0].trang, undefined);
});
