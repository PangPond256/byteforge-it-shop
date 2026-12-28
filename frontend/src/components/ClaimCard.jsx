// ประกันของสินค้าในคำสั่งซื้อหนึ่งรายการ: วันคงเหลือ ปุ่มแจ้งเคลม และความคืบหน้างานเคลม
import { useState } from 'react';
import ClaimForm from './ClaimForm.jsx';
import Steps from './Steps.jsx';
import { useOrder } from '../hooks/useOrder.js';
import { useLang } from '../i18n.jsx';
import { day } from '../lib/format.js';
import { CLAIM_DONE, CLAIM_STATUS } from '../../../shared/catalog.js';

const CLAIM_STEPS = ['received', 'checking', 'repairing', 'ready', 'closed'];
export const hasWarranty = (order) => order.status !== 'cancelled' && order.items.some((i) => i.warranty_months);

function Item({ item, send }) {
  const { lang, t } = useLang();
  const [filing, setFiling] = useState(false);
  const { claim, warranty_months: months, warranty_until: until } = item;
  const left = until ? Math.ceil((new Date(until) - Date.now()) / 86400_000) : null;
  const valid = left > 0;
  const open = claim && !CLAIM_DONE.includes(claim.status);
  const percent = valid ? Math.min(100, Math.round((left / (months * 30.4)) * 100)) : 0;
  const state = left === null ? 'waiting' : valid ? 'valid' : 'expired';

  return (
    <li className={`cover ${state}`}>
      <div className="cover-head">
        <b>{item.name}</b>
        <span className="cover-tag">
          {state === 'waiting' ? t('รอเริ่มประกัน', 'Not started') : valid ? t(`เหลือ ${left} วัน`, `${left} days left`) : t('หมดประกัน', 'Expired')}
        </span>
      </div>
      <div className="meter" aria-hidden="true"><i style={{ width: `${percent}%` }} /></div>
      <small className="muted">
        {state === 'waiting' ? t(`ประกัน ${months} เดือน เริ่มใช้สิทธิ์เมื่อคำสั่งซื้อสำเร็จ`, `${months}-month warranty, active once the order is completed`)
          : valid ? t(`ประกันถึง ${day(until, lang)}`, `Under warranty until ${day(until, lang)}`)
            : t(`หมดประกันเมื่อ ${day(until, lang)}`, `Warranty ended ${day(until, lang)}`)}
      </small>
      {claim && (
        <div className="claim-state">
          <small>{t('เรื่องเคลม', 'Claim')}: {claim.detail}</small>
          {claim.status === 'rejected'
            ? <p className="error">{t(CLAIM_STATUS.rejected)}</p>
            : <Steps labels={CLAIM_STEPS.map((s) => t(CLAIM_STATUS[s]))} current={CLAIM_STEPS.indexOf(claim.status)} />}
          {claim.note && <small>{t('ร้านแจ้ง', 'Shop')}: {claim.note}</small>}
        </div>
      )}
      {valid && !open && (filing
        ? <ClaimForm item={item} send={send} close={() => setFiling(false)} />
        : <button type="button" onClick={() => setFiling(true)}>{t('แจ้งเคลมชิ้นนี้', 'Claim this item')}</button>)}
    </li>
  );
}

export default function ClaimCard({ order: initial, phone }) {
  const { lang, t } = useLang();
  const { order, error, send } = useOrder(initial, phone);
  if (!hasWarranty(order)) {
    return <p className="muted">{t('คำสั่งซื้อนี้ไม่มีสินค้าที่มีประกัน', 'This order has no items under warranty')}</p>;
  }
  return (
    <section className="claim-order">
      <h3>{t('คำสั่งซื้อ', 'Order')} {order.code} <small className="muted">{day(order.created_at, lang)}</small></h3>
      <ul>
        {order.items.filter((i) => i.warranty_months).map((i) => <Item key={i.id} item={i} send={send} />)}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
