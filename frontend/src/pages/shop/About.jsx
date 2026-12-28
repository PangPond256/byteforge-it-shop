// เกี่ยวกับร้าน ติดต่อ และเงื่อนไขการซื้อ ใช้ข้อมูลจริงที่ตั้งไว้หลังบ้าน
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useShipping } from '../../hooks/useShipping.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';
import { PAY_WITHIN_HOURS } from '../../../../shared/catalog.js';

export default function About() {
  const { t } = useLang();
  const shipping = useShipping();
  const [shop, setShop] = useState(null);
  useEffect(() => { api('/api/about').then(setShop).catch(() => {}); }, []);

  // เมนูซ้าย + เนื้อหาหัวข้อที่เลือก
  const [params] = useSearchParams();
  const sections = {
    contact: ['📞', t('ติดต่อเรา', 'Contact us'), (
      <>
        <p>{t(`${shop?.name ?? 'ByteForge'} ขายอุปกรณ์ไอทีและช่วยจัดสเปคคอม`, `${shop?.name ?? 'ByteForge'} sells IT hardware and helps you plan a PC`)}</p>
        {shop?.phone && <p>{t('โทร', 'Phone')} <a href={`tel:${shop.phone}`}>{shop.phone}</a></p>}
        {shop?.address && <p className="lines">{shop.address}</p>}
        {shop && !shop.phone && !shop.address && <p className="muted">{t('สอบถามผู้ช่วย AI ที่มุมขวาล่างได้', 'Ask the AI assistant at the bottom right')}</p>}
      </>
    )],
    delivery: ['🚚', t('การจัดส่ง', 'Delivery'), (
      <>
        {shipping && <p>{!shipping.fee ? t('ส่งฟรีทุกคำสั่งซื้อ', 'Free delivery on every order')
          : t(`ค่าส่ง ${baht(shipping.fee)}`, `Delivery ${baht(shipping.fee)}`)}
          {shipping.fee > 0 && shipping.freeOver > 0 && t(` · ฟรีเมื่อซื้อครบ ${baht(shipping.freeOver)}`, ` · free over ${baht(shipping.freeOver)}`)}</p>}
        {shipping?.pickup && <p className="lines">{t('รับที่ร้านได้', 'Store pickup')}: {shipping.pickupAddress}</p>}
      </>
    )],
    payment: ['🔒', t('การชำระเงิน', 'Payment'), (
      <>
        <p>{t('โอนเงิน ร้านพักเงินไว้จนคุณกดยืนยันว่าได้รับของ หรือเก็บเงินปลายทาง', 'Bank transfer, held until you confirm receipt, or cash on delivery')}</p>
        <p>{t(`โอนเงินต้องแนบสลิปภายใน ${PAY_WITHIN_HOURS} ชั่วโมง มิฉะนั้นคำสั่งซื้อจะถูกยกเลิกอัตโนมัติ`, `Attach your transfer slip within ${PAY_WITHIN_HOURS} hours or the order is cancelled automatically`)}</p>
      </>
    )],
    warranty: ['🛠', t('ประกันและเคลม', 'Warranty'), (
      <>
        <p>{t('ระยะประกันระบุในหน้าสินค้าแต่ละรุ่น แจ้งเคลมพร้อมแนบรูปได้ออนไลน์', 'Each product page shows its warranty. File a claim online with photos.')}</p>
        <p><Link to="/track">{t('เช็กคำสั่งซื้อ / แจ้งเคลม', 'Track an order / claim')} →</Link></p>
      </>
    )],
  };
  const key = Object.hasOwn(sections, params.get('tab')) ? params.get('tab') : 'contact';
  const [icon, title, content] = sections[key];

  return (
    <div className="info">
      <nav className="info-menu" aria-label={t('ข้อมูลร้าน', 'Shop information')}>
        {Object.entries(sections).map(([k, [i, name]]) => (
          <Link key={k} to={`/about?tab=${k}`} className={k === key ? 'on' : ''}>{i} {name}</Link>
        ))}
      </nav>
      <section>
        <h1>{icon} {title}</h1>
        <div className="panel">{content}</div>
      </section>
    </div>
  );
}
