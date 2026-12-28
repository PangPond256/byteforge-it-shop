// ค้นหาสินค้า: ทุกคำที่พิมพ์ต้องพบในชื่อ แบรนด์ SKU หรือชื่อหมวด
import { CATEGORIES } from '../../../shared/catalog.js';

export function matchesQuery(product, query) {
  const category = CATEGORIES[product.category];
  const text = `${product.name} ${product.brand} ${product.sku} ${category?.th} ${category?.en}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}
