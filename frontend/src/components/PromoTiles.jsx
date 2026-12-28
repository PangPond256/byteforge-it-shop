// ป้ายโปรเล็ก 3 ช่องใต้สไลด์ ผู้ดูแลกำหนดเองได้ ช่องที่ไม่กำหนดระบบเลือกให้
import { Link } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';

const THEMES = ['deal', 'build', 'note']; // สีตามช่อง

export default function PromoTiles({ products, custom = [] }) {
  const { lang, t } = useLang();
  const shown = products.filter((p) => p.stock > 0 && p.images.length);
  const off = (p) => (p.list_price ? 1 - p.price / p.list_price : 0);
  // ไม่มีของลดราคา ใช้สินค้ามาใหม่แทน
  const deal = [...shown].sort((a, b) => off(b) - off(a) || b.id - a.id)[0];
  const part = shown.filter((p) => p.category === 'gpu').sort((a, b) => b.price - a.price)[0];

  const note = shown.filter((p) => p.category === 'notebook').sort((a, b) => a.price - b.price)[0];

  const auto = [
    deal && {
      to: `/product/${deal.id}`, image: `/api/images/${deal.images[0]}`, title: deal.name, more: baht(deal.price),
      label: off(deal) ? t(`ดีลเด็ด ลด ${Math.round(off(deal) * 100)}%`, `Top deal -${Math.round(off(deal) * 100)}%`) : t('มาใหม่', 'Just in'),
    },
    {
      to: '/build', image: part && `/api/images/${part.images[0]}`,
      label: t('จัดสเปคคอม', 'PC builder'), title: t('บอกงบ เราจัดให้', 'Tell us your budget'), more: `${t('เริ่มเลย', 'Start')} →`,
    },
    note && {
      to: '/products?category=notebook', image: `/api/images/${note.images[0]}`, label: t('โน้ตบุ๊ก', 'Notebooks'),
      title: t('พร้อมใช้ ไม่ต้องประกอบ', 'Ready to use, no building'), more: t(`เริ่ม ${baht(note.price)}`, `From ${baht(note.price)}`),
    },
  ];
  const tiles = auto.map((fallback, i) => {
    const own = custom.find((c) => c.slot === i + 1);
    if (!own) return fallback;
    // ลิงก์ไปหน้าสินค้า: ใช้รูปและราคาของสินค้านั้นถ้าไม่ได้ใส่รูปเอง
    const product = products.find((p) => own.link === `/product/${p.id}`);
    return {
      to: own.link,
      label: (lang === 'en' && own.label_en) || own.label,
      title: (lang === 'en' && own.title_en) || own.title,
      more: product ? baht(product.price) : `${t('ดูเลย', 'See more')} →`,
      image: own.has_image ? `/api/tile-images/${own.slot}?v=${own.image_rev}` : product?.images[0] && `/api/images/${product.images[0]}`,
    };
  });

  return (
    <div className="promo-tiles">
      {tiles.map((tile, i) => tile && (
        <Link key={THEMES[i]} className={`promo-tile ${THEMES[i]}`} to={tile.to}>
          <span>
            {tile.label && <small>{tile.label}</small>}
            <b>{tile.title}</b>
            <em>{tile.more}</em>
          </span>
          {tile.image && <img src={tile.image} alt="" />}
        </Link>
      ))}
    </div>
  );
}
