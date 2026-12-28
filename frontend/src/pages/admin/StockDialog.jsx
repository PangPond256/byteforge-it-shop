// กล่องปรับสต็อก: เลือกรับเข้าหรือตัดออก ใส่จำนวน และเหตุผล
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';

export default function StockDialog({ product, handle, close, done }) {
  const { t } = useLang();
  const dialog = useRef(null);
  const [add, setAdd] = useState(true);
  const [qty, setQty] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    input.current.focus();
  }, []);

  const amount = Number(qty) || 0;
  const after = product.stock + (add ? amount : -amount);

  async function submit(e) {
    e.preventDefault();
    const { reason } = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    setMessage('');
    try {
      await api(`/api/admin/products/${product.id}/stock`, { change: add ? amount : -amount, reason });
      await done();
      close();
    } catch (err) {
      if (err.status === 401) handle(err);
      else setMessage(err.message);
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={close}>
      <form className="form" onSubmit={submit}>
        <h3>{t('ปรับสต็อก', 'Adjust stock')}</h3>
        <p><b>{product.name}</b><br /><span className="muted">{product.sku} · {t(`ตอนนี้มี ${product.stock} ชิ้น`, `${product.stock} in stock now`)}</span></p>
        <div className="tabs">
          <button type="button" aria-pressed={add} className={add ? 'on' : ''} onClick={() => setAdd(true)}>+ {t('รับเข้า', 'Add')}</button>
          <button type="button" aria-pressed={!add} className={add ? '' : 'on'} onClick={() => setAdd(false)}>− {t('ตัดออก', 'Remove')}</button>
        </div>
        <label>{t('จำนวน', 'Quantity')}
          <input type="number" min="1" max={add ? 100000 : product.stock} required ref={input} value={qty} onChange={(e) => setQty(e.target.value)} />
        </label>
        <label>{t('เหตุผล', 'Reason')}
          <input name="reason" key={String(add)} required maxLength="200" defaultValue={add ? t('รับสินค้าเข้า', 'Stock received') : t('ตัดสินค้าชำรุด', 'Damaged goods')} />
        </label>
        {amount > 0 && <p className="hint">{t(`หลังบันทึกจะเหลือ ${after} ชิ้น`, `Stock after saving: ${after}`)}</p>}
        {message && <p className="error">{message}</p>}
        <button disabled={busy}>{t('บันทึก', 'Save')}</button>
        <button type="button" className="secondary" onClick={close}>{t('ยกเลิก', 'Cancel')}</button>
      </form>
    </dialog>
  );
}
