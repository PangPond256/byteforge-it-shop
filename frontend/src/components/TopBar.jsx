// แถบข้อความบนสุด: ค่าจัดส่งตามที่ร้านตั้งไว้จริง และบริการหลังการขาย
import { Link } from 'react-router-dom';
import { useShipping } from '../hooks/useShipping.js';
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';

export default function TopBar() {
  const { t } = useLang();
  const shipping = useShipping();
  return (
    <div className="top-bar">
      {shipping && (
        <span>🚚 {shipping.fee === 0 ? t('ส่งฟรีทุกคำสั่งซื้อ', 'Free delivery on every order')
          : shipping.freeOver > 0 ? t(`ส่งฟรีเมื่อซื้อครบ ${baht(shipping.freeOver)}`, `Free delivery from ${baht(shipping.freeOver)}`)
            : t(`ค่าจัดส่ง ${baht(shipping.fee)}`, `Delivery ${baht(shipping.fee)}`)}
          {shipping.pickup && t(' · รับที่ร้านได้', ' · store pickup available')}</span>
      )}
      <span className="extra">🔒 {t('โอนแล้วร้านพักเงินไว้จนคุณยืนยันรับของ', 'Transfers are held until you confirm receipt')}</span>
      <Link to="/track">{t('เช็กคำสั่งซื้อ / แจ้งเคลม', 'Track / warranty claim')} →</Link>
    </div>
  );
}
