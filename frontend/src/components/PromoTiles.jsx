// ป้าย 3 ช่องใต้สไลด์ ผู้ดูแลกำหนดเองได้ ช่องที่ไม่กำหนดเป็นทางเข้า จัดเอง / เซต / ช่วยเลือก
import { Link } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';

const THEMES = ['deal', 'build', 'note']; // สีตามช่อง

export default function PromoTiles({ products, custom = [] }) {
  const { lang, t } = useLang();
  const shown = products.filter((p) => p.stock > 0 && p.images.length);
  // รูปตัวแทนของแต่ละทาง: ใช้สินค้าจริงในร้าน
  const image = (category) => {
    const found = shown.filter((p) => p.category === category).sort((a, b) => b.price - a.price)[0];
    return found && `/api/images/${found.images[0]}`;
  };

  // ค่าเริ่มต้นคือทางเข้าซื้อคอมสามแบบ ตามความพร้อมของลูกค้า
  const auto = [
    {
      to: '/build?mode=manual', image: image('gpu'), label: t('จัดสเปคคอม', 'PC builder'),
      title: t('เลือกชิ้นส่วนเอง', 'Pick your own parts'), more: `${t('เริ่มจัด', 'Start')} →`,
    },
    {
      to: '/sets', image: image('case'), label: t('เซตคอม', 'PC sets'),
      title: t('ชุดพร้อมซื้อ เช็กความเข้ากันแล้ว', 'Ready sets, compatibility checked'), more: `${t('ดูเซต', 'See sets')} →`,
    },
    {
      to: '/build?mode=help', image: image('cpu'), label: t('ช่วยเลือก', 'Help me choose'),
      title: t('บอกการใช้งานและงบ เราจัดให้', 'Tell us the use and budget'), more: `${t('ให้ช่วยจัด', 'Get a build')} →`,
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
      {tiles.map((tile, i) => (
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
