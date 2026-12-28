// ค้นคำสั่งซื้อด้วยเลขและเบอร์โทร ใช้ทั้งหน้าติดตามและหน้าแจ้งเคลม
import { useCallback, useEffect, useState } from 'react';
import { useLang } from '../i18n.jsx';
import { api } from '../lib/api.js';

export default function OrderLookup({ initial, Card, button }) {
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

  // รู้เลขอยู่แล้ว (เพิ่งสั่งซื้อ หรือกดมาจากอีกหน้า): แสดงผลทันที
  useEffect(() => { if (initial) search(initial); }, [initial, search]);

  return (
    <>
      <form className="form lookup-form" onSubmit={(e) => { e.preventDefault(); search(Object.fromEntries(new FormData(e.target))); }}>
        <label>{t('เลขคำสั่งซื้อ', 'Order number')}
          <input name="code" placeholder="BF…" autoComplete="off" autoCapitalize="characters" spellCheck="false" required defaultValue={initial?.code} />
        </label>
        <label>{t('เบอร์โทรที่ใช้สั่ง', 'Phone used for the order')}
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={initial?.phone} />
        </label>
        <button>{button}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {found && <Card key={found.order.code} order={found.order} phone={found.phone} />}
    </>
  );
}
