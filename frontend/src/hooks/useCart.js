import { useEffect, useState } from 'react';
import { useLang } from '../i18n.jsx';

const MAX_PER_ITEM = 99;

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem('cart')) || {};
  } catch {
    return {};
  }
}

// ตะกร้าเก็บในเบราว์เซอร์เป็น { id: จำนวน }
export function useCart(products, toast) {
  const { t } = useLang();
  const [cart, setCart] = useState(loadCart);
  useEffect(() => { localStorage.setItem('cart', JSON.stringify(cart)); }, [cart]);

  const find = (id) => products?.find((p) => p.id === Number(id));
  const limit = (id) => Math.min(find(id)?.stock ?? 0, MAX_PER_ITEM);

  // จำกัดตามสต็อกล่าสุดเสมอ
  const rows = Object.entries(cart)
    .map(([id, qty]) => ({ ...find(id), qty: Math.min(qty, limit(id)) }))
    .filter((r) => r.qty > 0);
  const count = rows.reduce((n, r) => n + r.qty, 0);

  function setQty(id, qty) {
    if (qty > limit(id)) return toast(t('เกินจำนวนที่มีในสต็อก', 'Not enough stock'));
    setCart((c) => {
      const next = { ...c, [id]: qty };
      if (qty <= 0) delete next[id];
      return next;
    });
  }

  function add(ids, qty = 1) {
    const fits = ids.every((id) => (cart[id] || 0) + qty <= limit(id));
    const ok = ids.filter((id) => (cart[id] || 0) < limit(id));
    setCart((c) => ok.reduce((next, id) => ({ ...next, [id]: Math.min((next[id] || 0) + qty, limit(id)) }), c));
    toast(fits
      ? t('เพิ่มลงตะกร้าแล้ว', 'Added to cart')
      : t('บางรายการเกินจำนวนที่มีในสต็อก', 'Some items exceed the stock available'));
  }

  return { rows, count, setQty, add, clear: () => setCart({}) };
}
