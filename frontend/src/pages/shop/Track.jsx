// ติดตามคำสั่งซื้อ: สมาชิกเห็นประวัติของตัวเองทันที ผู้ที่ไม่ได้เข้าสู่ระบบค้นด้วยเลขคำสั่งซื้อและเบอร์โทร
import { Link } from 'react-router-dom';
import MyOrders from '../../components/MyOrders.jsx';
import OrderCard from '../../components/OrderCard.jsx';
import OrderLookup from '../../components/OrderLookup.jsx';
import { useLang } from '../../i18n.jsx';
import { baht } from '../../lib/format.js';

export default function Track({ lastOrder, me, setMe }) {
  const { t } = useLang();
  const find = t('ค้นหาคำสั่งซื้อ', 'Find order');
  return (
    <>
      <h2>📦 {me ? t('คำสั่งซื้อของฉัน', 'My orders') : t('ติดตามคำสั่งซื้อ', 'Track your order')}</h2>
      <p className="muted">
        {t('ดูสถานะการชำระเงินและการจัดส่ง', 'Payment and delivery status')} ·{' '}
        <Link to="/claim">{t('สินค้าเสีย? แจ้งเคลมประกัน', 'Faulty item? File a warranty claim')} →</Link>
      </p>
      {lastOrder && (
        <p className="success">
          {t('สั่งซื้อสำเร็จ เลขคำสั่งซื้อ', 'Order placed. Order number')} <b>{lastOrder.code}</b> {t('ยอดชำระ', 'Amount')} {baht(lastOrder.total)}
          {!me && ` ${t('(กรุณาจดเลขไว้)', '(please keep this number)')}`}
        </p>
      )}
      {me && (
        <>
          <MyOrders setMe={setMe} Card={OrderCard} />
          {/* คำสั่งซื้อที่สั่งก่อนเข้าสู่ระบบไม่ผูกกับบัญชี ยังค้นด้วยเลขได้ */}
          <details className="lookup">
            <summary>{t('ค้นหาคำสั่งซื้อที่สั่งโดยไม่ได้เข้าสู่ระบบ', 'Find an order placed without signing in')}</summary>
            <OrderLookup Card={OrderCard} button={find} />
          </details>
        </>
      )}
      {me === null && (
        <>
          <p className="hint"><Link to="/account">{t('เข้าสู่ระบบ', 'Sign in')}</Link> {t('เพื่อดูประวัติการสั่งซื้อทั้งหมดโดยไม่ต้องกรอกเลข', 'to see all your orders without typing anything')}</p>
          <OrderLookup initial={lastOrder} Card={OrderCard} button={find} />
        </>
      )}
    </>
  );
}
