import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ReceiptButton from '../../components/ReceiptButton.jsx';
import { Table } from '../../components/Table.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht, time } from '../../lib/format.js';
import { PAYMENTS, STATUS, nextStatuses, receiptReady, statusName } from '../../../../shared/catalog.js';
import { ask } from '../../components/dialog.js';

export default function Orders({ handle, onChange }) {
  const { lang, t } = useLang();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'all';
  const page = Number(params.get('page')) || 1;
  const [q, setQ] = useState('');
  const [data, reload] = useData(`/api/admin/orders?${new URLSearchParams({ status, q, page })}`, handle);
  const list = data?.orders;

  // เปลี่ยนแท็บหรือคำค้นแล้วกลับไปหน้าแรก
  const show = (tab, nextPage = 1) => setParams(
    { ...(tab !== 'all' && { status: tab }), ...(nextPage > 1 && { page: nextPage }) }, { replace: true });

  // เงื่อนไขของแต่ละแท็บอยู่ที่ backend/routes/admin/orders.js
  const TABS = [
    ['all', t('ทั้งหมด', 'All')],
    ['slips', t('สลิปรอตรวจ', 'Slips to check')],
    ['ship', t('รอจัดส่ง', 'To ship')],
    ['disputed', t('แจ้งปัญหา', 'Problems')],
    ['unpaid', t('รอลูกค้าโอน', 'Awaiting transfer')],
    ['shipped', t('จัดส่งแล้ว', 'Shipped')],
    ['completed', t('สำเร็จ', 'Completed')],
    ['cancelled', t('ยกเลิก', 'Cancelled')],
  ];

  // โอนเงิน: ใช้คำที่บอกว่าเกิดอะไรกับเงินที่พักไว้
  function label(o, s) {
    if (s === 'shipped') return t(statusName({ ...o, status: s }));
    if (o.payment === 'transfer') {
      if (s === 'paid') return t('รับเงินแล้ว (พักไว้)', 'Money received (hold)');
      if (s === 'completed') return t('ปล่อยเงินให้ร้าน', 'Release money to shop');
      if (s === 'cancelled' && o.held_at) return t('คืนเงินลูกค้า', 'Refund customer');
    }
    return t(STATUS[s]);
  }

  function question(o, s) {
    if (s === 'completed' && o.payment === 'transfer') return t('ปล่อยเงินที่พักไว้ให้ร้านและปิดคำสั่งซื้อ?', 'Release the held money and close this order?');
    if (s !== 'cancelled') return null;
    if (o.status === 'disputed') return t('คืนเงินลูกค้า? สต็อกจะไม่เพิ่มเอง ให้ปรับเมื่อได้ของคืน (ต้องโอนเงินคืนเองผ่านธนาคาร)', 'Refund? Stock is not restored; adjust it when the goods arrive. Send the money back through your bank.');
    if (o.held_at) return t('ยกเลิก คืนสต็อก และคืนเงินลูกค้า? (ต้องโอนเงินคืนเองผ่านธนาคาร)', 'Cancel, restock and refund? Send the money back through your bank.');
    return t('ยกเลิกคำสั่งซื้อและคืนสต็อก?', 'Cancel this order and return the stock?');
  }

  async function change(order, status) {
    const text = question(order, status);
    if (text && !await ask({ title: text, danger: status === 'cancelled' })) return;
    let tracking = '';
    if (status === 'shipped' && order.shipping_method !== 'pickup') {
      tracking = await ask({ title: t('ขนส่งและเลขพัสดุ', 'Carrier and tracking number'), input: t('เว้นว่างได้', 'Optional'), ok: t('บันทึกว่าส่งแล้ว', 'Mark as shipped') });
      if (tracking === null) return; // กดยกเลิก
    }
    try {
      await api(`/api/admin/orders/${order.id}/status`, { status, tracking });
    } catch (err) {
      handle(err);
    }
    reload();
    onChange?.();
  }

  return (
    <>
      <div className="toolbar">
        <input type="search" placeholder={t('ค้นหาเลขคำสั่งซื้อ ชื่อ เบอร์โทร หรือเลขพัสดุ', 'Search order number, name, phone or tracking')} value={q}
          onChange={(e) => { setQ(e.target.value); if (page > 1) show(status); }} />
      </div>
      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={key === status ? 'on' : ''} aria-pressed={key === status}
            onClick={() => show(key)}>
            {label} <b>{data?.counts[key] ?? 0}</b>
          </button>
        ))}
      </div>
    <Table heads={[t('เลขที่ / เวลา', 'Number / time'), t('ลูกค้า', 'Customer'), t('รายการ', 'Items'), t('ยอด', 'Amount'), t('สถานะ', 'Status'), t('เปลี่ยนเป็น', 'Change to')]}>
      {list?.map((o) => (
        <tr key={o.id}>
          <td>{o.code}<br /><small className="muted">{time(o.created_at, lang)}</small></td>
          <td>{o.customer}<br />{o.phone}<br /><small>{o.shipping_method === 'pickup' ? <b>{t('รับที่ร้าน', 'Store pickup')}</b> : o.address}</small></td>
          <td>{o.items.map((i, n) => <div key={n}>{i.name} × {i.qty}</div>)}</td>
          <td>
            {baht(o.total)}<br />
            {o.shipping_fee > 0 && <><small className="muted">{t('รวมค่าส่ง', 'incl. shipping')} {baht(o.shipping_fee)}</small><br /></>}
            {o.discount > 0 && <><small className="muted">{t('คูปอง', 'Coupon')} {o.coupon} −{baht(o.discount)}</small><br /></>}
            <small>{t(PAYMENTS[o.payment])}</small>
            {o.has_slip && <><br /><a href={`/api/admin/orders/${o.id}/slip`} target="_blank" rel="noreferrer">{t('ดูสลิป', 'View slip')}</a></>}
          </td>
          <td>
            <span className={`tag ${o.status}`}>{t(statusName(o))}</span>
            {o.tracking && <div><small>{o.tracking}</small></div>}
            {o.problem && <div className="error">{o.problem}</div>}
            {receiptReady(o) && <div><ReceiptButton load={() => api(`/api/admin/orders/${o.id}/receipt`)} /></div>}
          </td>
          <td>
            {nextStatuses(o).map((s) => (
              <button key={s} className={s === 'cancelled' ? 'secondary' : ''} onClick={() => change(o, s)}>
                {label(o, s)}
              </button>
            ))}
            {o.status === 'shipped' && !nextStatuses(o).length && <small className="muted">{t('รอลูกค้ายืนยันรับของ', 'Waiting for the customer to confirm')}</small>}
          </td>
        </tr>
      ))}
    </Table>
      {list && !list.length && <p className="muted empty">{t('ไม่มีคำสั่งซื้อในกลุ่มนี้', 'No orders in this group')}</p>}
      {data?.pages > 1 && (
        <nav className="pager" aria-label={t('เลือกหน้า', 'Pages')}>
          <button className="secondary" disabled={data.page <= 1} onClick={() => show(status, data.page - 1)}>‹ {t('ก่อนหน้า', 'Previous')}</button>
          <span>{t(`หน้า ${data.page} / ${data.pages} · ${data.total} รายการ`, `Page ${data.page} of ${data.pages} · ${data.total} orders`)}</span>
          <button className="secondary" disabled={data.page >= data.pages} onClick={() => show(status, data.page + 1)}>{t('ถัดไป', 'Next')} ›</button>
        </nav>
      )}
    </>
  );
}
