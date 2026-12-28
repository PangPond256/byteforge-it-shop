// ประวัติคำสั่งซื้อของสมาชิก สถานะอัปเดตเองโดยไม่ต้องกรอกเลขคำสั่งซื้อ
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { api } from '../lib/api.js';

export default function MyOrders({ setMe, Card, filter, empty }) {
  const { t } = useLang();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => api('/api/account/orders').then((list) => {
    setOrders(list);
    setError('');
  }).catch((e) => (e.status === 401 ? setMe(null) : setError(e.message))), [setMe]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  if (error && !orders) return <p className="error">{error}</p>;
  if (!orders) return <p className="muted">{t('กำลังโหลด…', 'Loading…')}</p>;
  if (!orders.length) {
    return <p className="muted">{t('ยังไม่มีคำสั่งซื้อ', 'No orders yet')} <Link to="/products">{t('เลือกซื้อสินค้า', 'Browse products')}</Link></p>;
  }
  const shown = filter ? orders.filter(filter) : orders;
  if (!shown.length) return <p className="muted">{empty}</p>;
  return shown.map((o) => <Card key={o.code} order={o} phone={o.phone} />);
}
