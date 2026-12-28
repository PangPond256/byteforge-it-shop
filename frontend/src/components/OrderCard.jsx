// คำสั่งซื้อหนึ่งรายการฝั่งลูกค้า: สถานะ การโอน แนบสลิป ยืนยันรับของ แจ้งปัญหา
import { useEffect, useState } from 'react';
import { useLang } from '../i18n.jsx';
import ClaimForm from './ClaimForm.jsx';
import MockQr from './MockQr.jsx';
import ReceiptButton from './ReceiptButton.jsx';
import ReviewForm from './ReviewForm.jsx';
import { api } from '../lib/api.js';
import { baht, time } from '../lib/format.js';
import { readBase64 } from '../lib/productForm.js';
import { CLAIM_DONE, CLAIM_STATUS, PAY_WITHIN_HOURS, receiptReady, statusName } from '../../../shared/catalog.js';
import { ask } from './dialog.js';

function PaymentBox({ order, send }) {
  const { lang, t } = useLang();
  const deadline = time(new Date(order.created_at).getTime() + PAY_WITHIN_HOURS * 3600_000, lang);
  const [bank, setBank] = useState(null);
  useEffect(() => { api('/api/payment-info').then(setBank).catch(() => {}); }, []);

  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) send('slip', { data: await readBase64(file) });
  }

  return (
    <div className="hint">
      {bank && (
        <p>
          {t('โอน', 'Transfer')} <b>{baht(order.total)}</b> {t('ไปที่', 'to')} {bank.bank}<br />
          <b>{bank.accountNumber}</b> {bank.accountName}
          {bank.promptpay && <><br />{t('พร้อมเพย์', 'PromptPay')} <b>{bank.promptpay}</b></>}
        </p>
      )}
      {!order.has_slip && (
        <p><b>{t(`กรุณาแนบสลิปภายใน ${deadline}`, `Attach your slip by ${deadline}`)}</b><br />
          {t('หากเลยกำหนด คำสั่งซื้อจะถูกยกเลิกอัตโนมัติ', 'After that the order is cancelled automatically')}</p>
      )}
      <MockQr code={order.code} total={order.total} />
      <label>
        {order.has_slip ? t('ส่งสลิปแล้ว รอร้านตรวจสอบ (ส่งใหม่ได้)', 'Slip received, waiting for the shop to check (you can resend)')
          : t('แนบสลิปโอนเงิน (JPG, PNG, WEBP ไม่เกิน 3MB)', 'Attach your transfer slip (JPG, PNG, WEBP up to 3MB)')}
        <br /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} />
      </label>
    </div>
  );
}

// ประกันของสินค้าแต่ละรายการ และปุ่มแจ้งเคลม
function Warranty({ item, send }) {
  const { lang, t } = useLang();
  const { claim, warranty_months: months, warranty_until: until } = item;
  const [filing, setFiling] = useState(false);
  if (!months) return null;
  const valid = until && new Date(until) >= new Date();
  const open = claim && !CLAIM_DONE.includes(claim.status);
  const day = until && new Date(until).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'medium' });

  return (
    <div className="warranty">
      <small>🛡 {!until ? t(`ประกัน ${months} เดือน (เริ่มใช้สิทธิ์เมื่อคำสั่งซื้อสำเร็จ)`, `${months}-month warranty (active once the order is completed)`)
        : valid ? t(`ประกันถึง ${day}`, `Under warranty until ${day}`) : t(`หมดประกันเมื่อ ${day}`, `Warranty ended ${day}`)}</small>
      {claim && <small>{t('เรื่องเคลม', 'Claim')}: <b>{t(CLAIM_STATUS[claim.status])}</b> · {claim.detail}{claim.note && ` · ${t('ร้านแจ้ง', 'Shop')}: ${claim.note}`}</small>}
      {valid && !open && (filing
        ? <ClaimForm item={item} send={send} close={() => setFiling(false)} />
        : <button className="secondary" onClick={() => setFiling(true)}>{t('แจ้งเคลม', 'File a claim')}</button>)}
    </div>
  );
}

export default function OrderCard({ order: initial, phone }) {
  const { lang, t } = useLang();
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

  async function confirmReceived() {
    if (await ask({
      title: t('ได้รับสินค้าครบและใช้งานได้แล้ว?', 'Received everything in working order?'),
      message: t('ยืนยันแล้วเงินจะโอนให้ร้านและย้อนกลับไม่ได้', 'This releases the money to the shop and cannot be undone.'),
      ok: t('ได้รับแล้ว', 'I received it'),
    })) send('confirm');
  }

  async function reportProblem() {
    const problem = await ask({ title: t('สินค้ามีปัญหาอะไร', 'What is wrong with your order?'), input: t('อธิบายอาการสั้น ๆ', 'Describe the problem'), ok: t('ส่งเรื่อง', 'Send') });
    if (problem) send('problem', { problem });
  }

  const held = order.payment === 'transfer';
  return (
    <div className="panel result">
      <h3>{order.code} <span className={`tag ${order.status}`}>{t(statusName(order))}</span></h3>
      <small className="muted">{time(order.created_at, lang)}</small>
      {order.items.map((i, n) => (
        <div key={n}>
          <div className="line">
            <span>{i.name} × {i.qty}</span><b>{baht(i.price * i.qty)}</b>
          </div>
          <Warranty item={i} send={send} />
          {order.status === 'completed' && <ReviewForm item={i} send={send} />}
        </div>
      ))}
      {order.discount > 0 && <p className="discount">{t('ส่วนลดคูปอง', 'Coupon')} {order.coupon}: −{baht(order.discount)}</p>}
      <p>
        {order.shipping_method === 'pickup' ? t('รับที่ร้าน', 'Store pickup') : t('ค่าจัดส่ง', 'Shipping')}: {order.shipping_fee ? baht(order.shipping_fee) : t('ฟรี', 'Free')}
        {order.tracking && <><br />{t('เลขพัสดุ', 'Tracking number')}: <b>{order.tracking}</b></>}
      </p>
      <div className="total">{t('รวม', 'Total')} <b>{baht(order.total)}</b></div>
      {receiptReady(order) && <p><ReceiptButton load={() => api('/api/track/receipt', { code: order.code, phone })} /></p>}
      {held && order.status === 'pending' && <PaymentBox order={order} send={send} />}
      {held && ['paid', 'shipped', 'disputed'].includes(order.status) && (
        <p className="success">🔒 {t('ร้านพักเงินของคุณไว้ จนกว่าคุณจะยืนยันรับของ (หากไม่แจ้งปัญหา ร้านปล่อยเงินได้หลังจัดส่ง 7 วัน)',
          'Your money is on hold until you confirm receipt (without a problem report the shop may release it 7 days after shipping)')}</p>
      )}
      {order.status === 'disputed' && <p className="error">{t('ปัญหาที่แจ้ง', 'Reported problem')}: {order.problem}</p>}
      {held && ['shipped', 'disputed'].includes(order.status) && (
        <p>
          <button onClick={confirmReceived}>{t('ได้รับสินค้าแล้ว', 'I received it')}</button>{' '}
          {order.status === 'shipped' && <button className="secondary" onClick={reportProblem}>{t('แจ้งปัญหา', 'Report a problem')}</button>}
        </p>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
