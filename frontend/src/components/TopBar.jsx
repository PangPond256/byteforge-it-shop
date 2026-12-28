// แถบข้อความบนสุด: ค่าจัดส่งตามที่ร้านตั้งไว้จริง และบริการหลังการขาย
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useShipping } from '../hooks/useShipping.js';
import { useLang } from '../i18n.jsx';
import { api } from '../lib/api.js';
import { baht } from '../lib/format.js';

export default function TopBar() {
  const { t } = useLang();
  const shipping = useShipping();
  const [phone, setPhone] = useState('');
  useEffect(() => { api('/api/about').then((shop) => setPhone(shop.phone)).catch(() => {}); }, []);
  return (
    <div className="top-bar">
      {phone && <a className="extra" href={`tel:${phone}`}>📞 {phone}</a>}
      {shipping && (
        <span>🚚 {shipping.fee === 0 ? t('ส่งฟรีทุกคำสั่งซื้อ', 'Free delivery on every order')
          : shipping.freeOver > 0 ? t(`ส่งฟรีเมื่อซื้อครบ ${baht(shipping.freeOver)}`, `Free delivery from ${baht(shipping.freeOver)}`)
            : t(`ค่าจัดส่ง ${baht(shipping.fee)}`, `Delivery ${baht(shipping.fee)}`)}
          {shipping.pickup && t(' · รับที่ร้านได้', ' · store pickup available')}</span>
      )}
      <span className="extra">🔒 {t('โอนแล้วร้านพักเงินไว้จนคุณยืนยันรับของ', 'Transfers are held until you confirm receipt')}</span>
      <Link to="/track">📦 {t('ติดตามคำสั่งซื้อ', 'Track order')}</Link>
      <Link to="/claim">🛡 {t('แจ้งเคลม', 'Warranty claim')}</Link>
    </div>
  );
}
