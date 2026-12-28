// คำสั่งซื้อ: สมาชิกเห็นประวัติของตัวเองทันที ผู้ที่ไม่ได้เข้าสู่ระบบค้นด้วยเลขคำสั่งซื้อและเบอร์โทร
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MyOrders from '../../components/MyOrders.jsx';
import OrderCard from '../../components/OrderCard.jsx';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';

function Lookup({ lastOrder }) {
  const { t } = useLang();
  const [found, setFound] = useState(null); // { order, phone }
  const [error, setError] = useState('');

  const search = useCallback(async ({ code, phone }) => {
    setFound(null);
    setError('');
    try {
      setFound({ order: await api('/api/track', { code, phone }), phone });
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // เพิ่งสั่งซื้อ: แสดงคำสั่งซื้อพร้อมช่องทางโอนทันที
  useEffect(() => { if (lastOrder) search(lastOrder); }, [lastOrder, search]);

  return (
    <>
      <p className="muted">{t('ใส่เลขคำสั่งซื้อและเบอร์โทร เพื่อดูสถานะ วันหมดประกัน และแจ้งเคลม', 'Enter the order number and phone to see status, warranty dates and file claims')}</p>
      <form className="form" onSubmit={(e) => { e.preventDefault(); search(Object.fromEntries(new FormData(e.target))); }}>
        <input name="code" placeholder={t('เลขคำสั่งซื้อ', 'Order number')} required defaultValue={lastOrder?.code} />
        <input name="phone" placeholder={t('เบอร์โทรที่ใช้สั่ง', 'Phone used for the order')} required defaultValue={lastOrder?.phone} />
        <button>{t('ค้นหา', 'Search')}</button>
      </form>
      {error && <p className="error">{error}</p>}
      {found && <OrderCard key={found.order.code} order={found.order} phone={found.phone} />}
    </>
  );
}

export default function Track({ lastOrder, me, setMe }) {
  const { t } = useLang();
  return (
    <>
      <h2>{me ? t('คำสั่งซื้อของฉัน', 'My orders') : t('เช็กคำสั่งซื้อและประกัน', 'Order and warranty check')}</h2>
      {lastOrder && (
        <p className="success">
          {t('สั่งซื้อสำเร็จ เลขคำสั่งซื้อ', 'Order placed. Order number')} <b>{lastOrder.code}</b> {t('ยอดชำระ', 'Amount')} {baht(lastOrder.total)}
          {!me && ` ${t('(กรุณาจดเลขไว้)', '(please keep this number)')}`}
        </p>
      )}
      {me && (
        <>
          <p className="muted">{t('สถานะอัปเดตให้อัตโนมัติ ดูวันหมดประกันและแจ้งเคลมได้จากรายการด้านล่าง', 'Statuses update automatically. Warranty dates and claims are in each order below.')}</p>
          <MyOrders setMe={setMe} />
          {/* คำสั่งซื้อที่สั่งก่อนเข้าสู่ระบบไม่ผูกกับบัญชี ยังค้นด้วยเลขได้ */}
          <details className="lookup">
            <summary>{t('ค้นหาคำสั่งซื้อที่สั่งโดยไม่ได้เข้าสู่ระบบ', 'Find an order placed without signing in')}</summary>
            <Lookup />
          </details>
        </>
      )}
      {me === null && (
        <>
          <p className="hint"><Link to="/account">{t('เข้าสู่ระบบ', 'Sign in')}</Link> {t('เพื่อดูประวัติการสั่งซื้อทั้งหมดโดยไม่ต้องกรอกเลข', 'to see all your orders without typing anything')}</p>
          <Lookup lastOrder={lastOrder} />
        </>
      )}
    </>
  );
}
