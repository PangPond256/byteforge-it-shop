// สินค้าที่เพิ่งดู เก็บในเบราว์เซอร์ของลูกค้าเท่านั้น
const KEY = 'recent';

export function recentIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

export function remember(id) {
  localStorage.setItem(KEY, JSON.stringify([id, ...recentIds().filter((x) => x !== id)].slice(0, 8)));
}
