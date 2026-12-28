// ปุ่มเปิดใบเสร็จรับเงิน แสดงบนจอแล้วพิมพ์หรือบันทึกเป็น PDF ได้
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';
import { bahtText } from '../../../shared/bahtText.js';
import { PAYMENTS } from '../../../shared/catalog.js';

function Receipt({ data, close }) {
  const { lang, t } = useLang();
  useEffect(() => {
    const escape = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [close]);
  const { seller, buyer } = data;
  const goods = data.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const paid = new Date(data.paidAt).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'long' });

  return createPortal(
    <div className="receipt-view" role="dialog" aria-modal="true" aria-label={t('ใบเสร็จรับเงิน', 'Receipt')}>
      <div className="receipt-sheet">
        <div className="receipt-tools">
          <button type="button" onClick={() => window.print()}>🖨️ {t('พิมพ์ / บันทึก PDF', 'Print / save PDF')}</button>
          <button type="button" className="secondary" autoFocus onClick={close}>{t('ปิด', 'Close')}</button>
        </div>
        <div className="receipt-head">
          <div>
            <h2>{seller.name}</h2>
            {seller.address && <p>{seller.address}</p>}
            {seller.phone && <p>{t('โทร', 'Tel.')} {seller.phone}</p>}
            {seller.taxId && <p>{t('เลขประจำตัวผู้เสียภาษี', 'Tax ID')} {seller.taxId}</p>}
          </div>
          <div>
            <h3>{t('ใบเสร็จรับเงิน', 'Receipt')}</h3>
            <p>{t('เลขที่', 'No.')} <b>{data.number}</b></p>
            <p>{t('วันที่รับเงิน', 'Paid on')} {paid}</p>
            <p>{t('คำสั่งซื้อ', 'Order')} {data.code}</p>
          </div>
        </div>
        <p>{t('ได้รับเงินจาก', 'Received from')}: <b>{buyer.name}</b> · {buyer.phone}{buyer.address && <><br />{buyer.address}</>}</p>
        <table>
          <thead><tr><th>{t('รายการ', 'Item')}</th><th>{t('จำนวน', 'Qty')}</th><th>{t('ราคา', 'Price')}</th><th>{t('รวม', 'Amount')}</th></tr></thead>
          <tbody>{data.items.map((i, n) => <tr key={n}><td>{i.name}</td><td>{i.qty}</td><td>{baht(i.price)}</td><td>{baht(i.price * i.qty)}</td></tr>)}</tbody>
          <tfoot>
            <tr><td colSpan="3">{t('รวมค่าสินค้า', 'Goods')}</td><td>{baht(goods)}</td></tr>
            {data.discount > 0 && <tr><td colSpan="3">{t('ส่วนลดคูปอง', 'Coupon')} {data.coupon}</td><td>−{baht(data.discount)}</td></tr>}
            {data.shippingFee > 0 && <tr><td colSpan="3">{t('ค่าจัดส่ง', 'Shipping')}</td><td>{baht(data.shippingFee)}</td></tr>}
            <tr><th colSpan="3">{t('ยอดรับเงินสุทธิ', 'Total received')}{lang === 'th' && ` (${bahtText(data.total)})`}</th><th>{baht(data.total)}</th></tr>
          </tfoot>
        </table>
        <p>{t('ชำระโดย', 'Paid by')}: {data.payment === 'cod' ? t(PAYMENTS.cod) : t('โอนเงิน', 'Bank transfer')}</p>
        <p><small>{t('เอกสารนี้ไม่ใช่ใบกำกับภาษี', 'This is not a tax invoice.')}</small></p>
      </div>
    </div>, document.body);
}

export default function ReceiptButton({ load }) {
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  async function open() {
    setError('');
    try {
      setData(await load());
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <button type="button" className="secondary" onClick={open}>🧾 {t('ใบเสร็จรับเงิน', 'Receipt')}</button>
      {error && <span className="error"> {error}</span>}
      {data && <Receipt data={data} close={() => setData(null)} />}
    </>
  );
}
