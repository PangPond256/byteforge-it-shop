import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CouponBox from '../../components/CouponBox.jsx';
import { Thumb } from '../../components/product.jsx';
import { useShipping } from '../../hooks/useShipping.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';
import { PAYMENTS } from '../../../../shared/catalog.js';
import { shippingFee } from '../../../../shared/shipping.js';

export default function Cart({ rows, setQty, toast, reload, done, me }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [payment, setPayment] = useState('transfer');
  const [method, setMethod] = useState('delivery');
  const shipping = useShipping();
  const [coupon, setCoupon] = useState(null); // { code, discount } ที่เซิร์ฟเวอร์ตรวจแล้ว
  const subtotal = rows.reduce((s, r) => s + r.price * r.qty, 0);
  const fee = shipping ? shippingFee(shipping, method, subtotal) : 0;
  const discount = coupon?.discount ?? 0;

  async function submit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    try {
      const order = await api('/api/orders',
        { ...form, shipping: method, coupon: coupon?.code, items: rows.map(({ id, qty }) => ({ id, qty })) });
      done({ ...order, phone: form.phone });
      navigate('/track');
    } catch (err) {
      toast(err.message);
      reload();
      setBusy(false);
    }
  }

  if (!rows.length) {
    return <><h2>{t('ตะกร้าสินค้า', 'Your cart')}</h2><p className="muted">{t('ยังไม่มีสินค้าในตะกร้า', 'Your cart is empty')}</p><p><Link className="cta" to="/products">{t('เลือกซื้อสินค้า', 'Browse products')}</Link></p></>;
  }
  return (
    <>
      <h2>{t('ตะกร้าสินค้า', 'Your cart')}</h2>
      {rows.map((r) => (
        <div className="line" key={r.id}>
          <Link to={`/product/${r.id}`} className="line-item"><Thumb product={r} /><span>{r.name}<small className="muted">{baht(r.price)}</small></span></Link>
          <span className="qty">
            <button onClick={() => setQty(r.id, r.qty - 1)}>−</button> {r.qty}{' '}
            <button onClick={() => setQty(r.id, r.qty + 1)}>+</button>
          </span>
          <b>{baht(r.price * r.qty)}</b>
          <button className="secondary" onClick={() => setQty(r.id, 0)}>{t('ลบ', 'Remove')}</button>
        </div>
      ))}
      <CouponBox rows={rows} subtotal={subtotal} applied={coupon} setApplied={setCoupon} />
      <div className="summary">
        <div><span>{t('ค่าสินค้า', 'Subtotal')}</span><span>{baht(subtotal)}</span></div>
        {discount > 0 && <div className="discount"><span>{t('ส่วนลดคูปอง', 'Coupon')} {coupon.code}</span><span>−{baht(discount)}</span></div>}
        <div><span>{t('ค่าจัดส่ง', 'Shipping')}</span><span>{fee ? baht(fee) : t('ฟรี', 'Free')}</span></div>
        <div className="total"><span>{t('รวมทั้งหมด', 'Grand total')}</span><b>{baht(subtotal - discount + fee)}</b></div>
        {fee > 0 && shipping.freeOver > 0 && <small className="muted">{t(`ซื้อเพิ่มอีก ${baht(shipping.freeOver - subtotal)} ส่งฟรี`, `Add ${baht(shipping.freeOver - subtotal)} more for free delivery`)}</small>}
      </div>
      <form className="form" onSubmit={submit} key={me?.phone ?? 'guest'}>
        <h3>{t('ข้อมูลจัดส่ง', 'Delivery details')}</h3>
        {me === null && <small><Link to="/account">{t('เข้าสู่ระบบหรือสมัครสมาชิก', 'Sign in or sign up')}</Link> {t('เพื่อเก็บประวัติคำสั่งซื้อ (ไม่สมัครก็สั่งได้)', 'to keep your order history (optional)')}</small>}
        <input name="customer" defaultValue={me?.name} placeholder={t('ชื่อ-นามสกุล', 'Full name')} required maxLength="100" />
        <input name="phone" defaultValue={me?.phone} placeholder={t('เบอร์โทร', 'Phone number')} required pattern="0\d{8,9}" />
        {shipping?.pickup && (
          <select aria-label={t('วิธีรับสินค้า', 'Delivery method')} value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="delivery">{t('จัดส่งถึงที่อยู่', 'Deliver to my address')}</option>
            <option value="pickup">{t('รับที่ร้าน (ไม่มีค่าส่ง)', 'Pick up in store (no fee)')}</option>
          </select>
        )}
        {method === 'pickup'
          ? <p className="hint">📍 {shipping.pickupAddress}</p>
          : <textarea name="address" defaultValue={me?.address} placeholder={t('ที่อยู่จัดส่ง', 'Delivery address')} required maxLength="500" />}
        <select name="payment" value={payment} onChange={(e) => setPayment(e.target.value)}>
          {Object.entries(PAYMENTS).map(([key, name]) => <option key={key} value={key}>{t(name)}</option>)}
        </select>
        {payment === 'transfer' && <p className="hint">🔒 {t('หลังสั่งซื้อจะเห็นเลขบัญชีและช่องแนบสลิป ร้านพักเงินไว้จนกว่าคุณกดยืนยันรับของ', 'Next you will see the account and slip upload. The shop holds the money until you confirm receipt.')}</p>}
        <button disabled={busy}>{t('ยืนยันสั่งซื้อ', 'Place order')}</button>
      </form>
    </>
  );
}
