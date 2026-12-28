import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../../components/product.jsx';
import { WishlistContext } from '../../hooks/useWishlist.js';
import { useLang } from '../../i18n.jsx';
import { baht } from '../../lib/format.js';

export default function Wishlist({ products, add, compare }) {
  const { t } = useLang();
  const { saved } = useContext(WishlistContext);
  const items = products.filter((p) => p.id in saved);

  return (
    <>
      <h2>♥ {t('รายการโปรด', 'Saved products')}</h2>
      {!items.length && <p>{t('กดรูปหัวใจที่สินค้าเพื่อเก็บไว้ดูภายหลัง', 'Tap the heart on a product to keep it here')} <Link to="/products">{t('ไปเลือกสินค้า', 'Browse products')}</Link></p>}
      {items.length > 0 && <p className="muted">{t('เก็บไว้ในเบราว์เซอร์เครื่องนี้', 'Kept in this browser')}</p>}
      <div className="grid">
        {items.map((p) => {
          const drop = saved[p.id] - p.price;
          return (
            <div className="saved" key={p.id}>
              {drop > 0 && <b className="price-drop">↓ {t(`ถูกลง ${baht(drop)} ตั้งแต่คุณบันทึก`, `${baht(drop)} cheaper than when you saved it`)}</b>}
              <ProductCard product={p} add={add} compare={compare} />
            </div>
          );
        })}
      </div>
    </>
  );
}
