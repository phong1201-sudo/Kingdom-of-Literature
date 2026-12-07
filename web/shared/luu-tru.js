// localStorage bọc try/catch: chế độ ẩn danh, bộ nhớ đầy hay dữ liệu hỏng không được làm sập game.

export function docLuu(khoa, macDinh) {
  try {
    const s = localStorage.getItem(khoa);
    if (s === null) return macDinh;
    const v = JSON.parse(s);
    return v && typeof v === 'object' ? v : macDinh;
  } catch {
    return macDinh;
  }
}

export function ghiLuu(khoa, giaTri) {
  try {
    localStorage.setItem(khoa, JSON.stringify(giaTri));
    return true;
  } catch {
    return false;
  }
}
