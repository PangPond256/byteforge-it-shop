import { useState } from 'react';
import { useLang } from '../i18n.jsx';

const MAX = 3;

// สินค้าที่เลือกไว้เปรียบเทียบ (หมวดเดียวกัน สูงสุด 3 รุ่น)
export function useCompare(products, toast) {
  const { t } = useLang();
  const [ids, setIds] = useState([]);
  const items = ids.map((id) => products?.find((p) => p.id === id)).filter(Boolean);

  function toggle(product) {
    if (ids.includes(product.id)) return setIds(ids.filter((id) => id !== product.id));
    if (items.length && items[0].category !== product.category) {
      toast(t('เปรียบเทียบได้เฉพาะสินค้าหมวดเดียวกัน เริ่มรายการใหม่ให้แล้ว', 'Only one category can be compared; started a new list'));
      return setIds([product.id]);
    }
    if (items.length >= MAX) return toast(t(`เปรียบเทียบได้สูงสุด ${MAX} รุ่น`, `Compare up to ${MAX} products`));
    setIds([...ids, product.id]);
  }

  return { items, has: (id) => ids.includes(id), toggle, clear: () => setIds([]) };
}
