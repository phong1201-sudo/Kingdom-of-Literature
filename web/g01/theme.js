// Giao diện G01: tên tệp hình, vị trí điểm chạm, lời thoại cố định của thám tử.
// Đổi tranh ở đây; không đổi dữ liệu hay luật. Đồ vật thứ k trong tranh ↔ trang[k] của nhiệm vụ.
// Không có nội dung học tập trong file này.

const THU_MUC_ASSET = new URL('../assets/g01/', import.meta.url);

/** Đường dẫn đầy đủ tới một tệp trong web/assets/g01/ (null nếu không có tên). */
export function duongDanAsset(ten) {
  return ten ? new URL(ten, THU_MUC_ASSET).href : null;
}

export const theme = {
  tham_tu: {
    anh: 'tham-tu.webp', // 640×1040
    ten: 'Thám tử',
    loi_thoai: [
      'Có vụ mới cần con giúp đây!',
      'Đọc thật kỹ yêu cầu và gạch chân những từ quan trọng trước khi điều tra nhé.',
    ],
    loi_thoai_phong: 'Chạm vào từng đồ vật để tìm manh mối trong văn bản.',
  },
  phong: {
    // Tranh căn phòng (vd 'phong.webp' trong web/assets/g01/). null hoặc tệp không tải được
    // → dùng nền CSS + biểu tượng emoji.
    anh: null,
    ti_le: '4 / 3', // tỉ lệ khung tranh cố định (rộng / cao)
  },
  // Vị trí điểm chạm theo % khung tranh (x từ trái, y từ trên). Thứ tự = trang[0], trang[1]...
  // Nhiệm vụ có nhiều trang hơn số điểm ở đây → trang dư hiện thành nút dưới tranh.
  do_vat: [
    { x: 20, y: 30, bieu_tuong: '📚' },
    { x: 52, y: 22, bieu_tuong: '🖼️' },
    { x: 82, y: 34, bieu_tuong: '🕰️' },
    { x: 22, y: 74, bieu_tuong: '🗄️' },
    { x: 52, y: 66, bieu_tuong: '🧺' },
    { x: 81, y: 76, bieu_tuong: '🪴' },
  ],
};
