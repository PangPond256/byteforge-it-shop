import { Link } from 'react-router-dom';
import { useShipping } from '../hooks/useShipping.js';
import { useLang } from '../i18n.jsx';

export default function Footer() {
  const { t } = useLang();
  const shipping = useShipping();
  return (
    <footer className="shop-footer">
      <div>
        <b className="logo">Byte<b>Forge</b></b>
        <p>{t('อุปกรณ์ไอทีและจัดสเปคคอม', 'IT hardware and PC building')}</p>
        {shipping?.pickup && shipping.pickupAddress && <p>{t('รับที่ร้าน', 'Store pickup')}: {shipping.pickupAddress}</p>}
      </div>
      <nav aria-label={t('เลือกซื้อ', 'Shop')}>
        <b>{t('เลือกซื้อ', 'Shop')}</b>
        <Link to="/products">{t('สินค้าทั้งหมด', 'All products')}</Link>
        <Link to="/build">{t('จัดสเปคคอม', 'PC builder')}</Link>
        <Link to="/compare">{t('เปรียบเทียบสินค้า', 'Compare products')}</Link>
        <Link to="/sets">{t('เซตคอมจากร้าน', 'PC sets')}</Link>
        <Link to="/articles">{t('บทความ', 'Articles')}</Link>
      </nav>
      <nav aria-label={t('บริการลูกค้า', 'Customer service')}>
        <b>{t('บริการลูกค้า', 'Customer service')}</b>
        <Link to="/track">{t('เช็กคำสั่งซื้อ', 'Track an order')}</Link>
        <Link to="/claim">{t('แจ้งเคลมประกัน', 'Warranty claims')}</Link>
        <Link to="/account">{t('บัญชีสมาชิก', 'My account')}</Link>
        <Link to="/about">{t('เกี่ยวกับร้านและติดต่อ', 'About & contact')}</Link>
      </nav>
      <div>
        <b>{t('การชำระเงิน', 'Payment')}</b>
        <p>{t('โอนเงิน (ร้านพักไว้จนคุณยืนยันรับของ) หรือเก็บเงินปลายทาง', 'Bank transfer (held until you confirm receipt) or cash on delivery')}</p>
        <p><a href="/admin">{t('เข้าสู่ระบบผู้ดูแลร้าน', 'Staff sign in')}</a></p>

      </div>
    </footer>
  );
}
