import { useContext } from 'react';
import { WishlistContext } from '../hooks/useWishlist.js';
import { useLang } from '../i18n.jsx';

// ปุ่มหัวใจ: บนการ์ดเป็นไอคอน บนหน้าสินค้ามีข้อความ
export function Heart({ product, label }) {
  const { t } = useLang();
  const list = useContext(WishlistContext);
  if (!list) return null;
  const on = list.has(product.id);
  const name = on ? t('เอาออกจากรายการโปรด', 'Remove from saved') : t('เก็บไว้ในรายการโปรด', 'Save for later');
  return (
    <button type="button" className={label ? 'secondary heart-text' : 'heart'} aria-pressed={on}
      title={name} aria-label={name} onClick={() => list.toggle(product)}>
      {on ? '♥' : '♡'}{label && ` ${on ? t('อยู่ในรายการโปรด', 'Saved') : t('รายการโปรด', 'Save')}`}
    </button>
  );
}
