import { useCallback, useEffect, useState } from 'react';
import OrderCard from '../../components/OrderCard.jsx';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';

export default function Track({ lastOrder }) {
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
      <h2>{t('เช็กคำสั่งซื้อและประกัน', 'Order and warranty check')}</h2>
      <p className="muted">{t('ใส่เลขคำสั่งซื้อและเบอร์โทร เพื่อดูสถานะ วันหมดประกัน และแจ้งเคลม', 'Enter the order number and phone to see status, warranty dates and file claims')}</p>
      {lastOrder && (
        <p className="success">
          {t('สั่งซื้อสำเร็จ เลขคำสั่งซื้อ', 'Order placed. Order number')} <b>{lastOrder.code}</b> {t('ยอดชำระ', 'Amount')} {baht(lastOrder.total)} {t('(กรุณาจดเลขไว้)', '(please keep this number)')}
        </p>
      )}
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
