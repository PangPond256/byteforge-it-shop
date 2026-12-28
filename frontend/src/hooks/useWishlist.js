// รายการโปรด เก็บในเบราว์เซอร์ { id: ราคาตอนที่บันทึก } จึงบอกได้ว่าราคาลดลงหรือยัง
import { createContext, useEffect, useState } from 'react';
import { useLang } from '../i18n.jsx';

export const WishlistContext = createContext(null);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem('wishlist'));
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

export function useWishlist(toast) {
  const { t } = useLang();
  const [saved, setSaved] = useState(load);
  useEffect(() => { localStorage.setItem('wishlist', JSON.stringify(saved)); }, [saved]);

  function toggle({ id, price }) {
    const next = { ...saved };
    if (id in next) delete next[id];
    else next[id] = price;
    setSaved(next);
    toast(id in next ? t('เก็บไว้ในรายการโปรดแล้ว', 'Saved to your list') : t('เอาออกจากรายการโปรดแล้ว', 'Removed from your list'));
  }

  return { saved, has: (id) => id in saved, toggle, count: Object.keys(saved).length };
}
