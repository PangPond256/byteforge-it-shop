// คำสั่งซื้อหนึ่งรายการ: ส่งคำสั่งกลับร้าน แล้วใช้ข้อมูลล่าสุดที่ได้คืนมา
import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export function useOrder(initial, phone) {
  const [order, setOrder] = useState(initial);
  const [error, setError] = useState('');
  useEffect(() => { setOrder(initial); }, [initial]);

  async function send(action, extra) {
    setError('');
    try {
      setOrder(await api(`/api/track/${action}`, { code: order.code, phone, ...extra }));
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  }

  return { order, error, send };
}
