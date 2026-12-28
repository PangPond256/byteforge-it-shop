// เกี่ยวกับร้าน ติดต่อ และเงื่อนไขการซื้อ ใช้ข้อมูลจริงที่ตั้งไว้หลังบ้าน
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShipping } from '../../hooks/useShipping.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';

export default function About() {
  const { t } = useLang();
  const shipping = useShipping();
  const [shop, setShop] = useState(null);
  useEffect(() => { api('/api/about').then(setShop).catch(() => {}); }, []);

  return (
    <>
      <h1>{t('เกี่ยวกับร้านและติดต่อ', 'About & contact')}</h1>
      <p>{t(`${shop?.name ?? 'ByteForge'} ขายอุปกรณ์ไอทีและช่วยจัดสเปคคอม`, `${shop?.name ?? 'ByteForge'} sells IT hardware and helps you plan a PC`)}</p>
      <div className="info-cards">
        <section>
          <h2>📞 {t('ติดต่อ', 'Contact')}</h2>
          {shop?.phone && <p>{t('โทร', 'Phone')} <a href={`tel:${shop.phone}`}>{shop.phone}</a></p>}
          {shop?.address && <p className="lines">{shop.address}</p>}
          {shop && !shop.phone && !shop.address && <p className="muted">{t('สอบถามผู้ช่วย AI ที่มุมขวาล่างได้', 'Ask the AI assistant at the bottom right')}</p>}
        </section>
        <section>
          <h2>🚚 {t('การจัดส่ง', 'Delivery')}</h2>
          {shipping && <p>{!shipping.fee ? t('ส่งฟรีทุกคำสั่งซื้อ', 'Free delivery on every order')
            : t(`ค่าส่ง ${baht(shipping.fee)}`, `Delivery ${baht(shipping.fee)}`)}
            {shipping.fee > 0 && shipping.freeOver > 0 && t(` · ฟรีเมื่อซื้อครบ ${baht(shipping.freeOver)}`, ` · free over ${baht(shipping.freeOver)}`)}</p>}
          {shipping?.pickup && <p className="lines">{t('รับที่ร้านได้', 'Store pickup')}: {shipping.pickupAddress}</p>}
        </section>
        <section>
          <h2>🔒 {t('การชำระเงิน', 'Payment')}</h2>
          <p>{t('โอนเงิน ร้านพักเงินไว้จนคุณกดยืนยันว่าได้รับของ หรือเก็บเงินปลายทาง', 'Bank transfer, held until you confirm receipt, or cash on delivery')}</p>
        </section>
        <section>
          <h2>🛠 {t('ประกันและเคลม', 'Warranty')}</h2>
          <p>{t('ระยะประกันระบุในหน้าสินค้าแต่ละรุ่น แจ้งเคลมพร้อมแนบรูปได้ออนไลน์', 'Each product page shows its warranty. File a claim online with photos.')}</p>
          <p><Link to="/track">{t('เช็กคำสั่งซื้อ / แจ้งเคลม', 'Track an order / claim')} →</Link></p>
        </section>
      </div>
    </>
  );
}
