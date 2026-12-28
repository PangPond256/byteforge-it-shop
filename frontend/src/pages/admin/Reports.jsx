import { useCallback, useEffect, useState } from 'react';
import { BarChart } from '../../components/BarChart.jsx';
import { Table } from '../../components/Table.jsx';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { downloadCsv } from '../../lib/csv.js';
import { baht, time } from '../../lib/format.js';
import { PAYMENTS, STATUS } from '../../../../shared/catalog.js';

const isoDay = (offset) => new Date(Date.now() - offset * 86400000).toLocaleDateString('sv-SE');

export default function Reports({ handle }) {
  const { lang, t } = useLang();
  const [from, setFrom] = useState(isoDay(29));
  const [to, setTo] = useState(isoDay(0));
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    if (from && to && from <= to) {
      api(`/api/admin/sales?from=${from}&to=${to}`).then(setData).catch(handle);
    }
  }, [from, to, handle]);
  useEffect(load, [load]);

  const revenue = data?.records.reduce((s, r) => s + r.total, 0) ?? 0;

  return (
    <>
      <div className="toolbar">
        <label>{t('ตั้งแต่', 'From')} <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>{t('ถึง', 'To')} <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
        <button className="secondary" onClick={load}>{t('รีเฟรช', 'Refresh')}</button>
        <button disabled={!data?.records.length} onClick={() => downloadCsv(`sales_${from}_${to}.csv`,
          [t('เลขคำสั่งซื้อ', 'Order'), t('เวลารับเงิน', 'Paid at'), t('วิธีชำระ', 'Payment'), t('สถานะ', 'Status'), t('ยอด', 'Amount')],
          data.records.map((r) => [r.code, time(r.paid_at, lang), t(PAYMENTS[r.payment]), t(STATUS[r.status]), r.total]))}>
          {t('ดาวน์โหลด CSV', 'Download CSV')}
        </button>
      </div>
      {data && (
        <>
          <div className="stats">
            <div className="panel"><small>{t('รายได้ในช่วงนี้', 'Revenue in period')}</small><b>{baht(revenue)}</b></div>
            <div className="panel"><small>{t('คำสั่งซื้อที่รับเงินแล้ว', 'Paid orders')}</small><b>{data.records.length}</b></div>
            <div className="panel"><small>{t('สินค้าที่ขายได้ (ชิ้น)', 'Units sold')}</small><b>{data.products.reduce((s, p) => s + p.qty, 0)}</b></div>
          </div>
          {data.days.length > 0 && <BarChart days={data.days} />}
          <h3>{t('ยอดขายตามสินค้า', 'Sales by product')}</h3>
          <Table heads={['SKU', t('สินค้า', 'Product'), t('จำนวน', 'Qty'), t('รายได้', 'Revenue')]}>
            {data.products.map((p) => (
              <tr key={p.sku + p.name}><td>{p.sku}</td><td>{p.name}</td><td>{p.qty}</td><td>{baht(p.revenue)}</td></tr>
            ))}
          </Table>
          {!data.products.length && <p className="muted empty">{t('ยังไม่มียอดขายในช่วงวันที่นี้', 'Nothing sold in this period')}</p>}
          <h3>{t('บันทึกการขาย', 'Sales records')}</h3>
          <Table heads={[t('เลขคำสั่งซื้อ', 'Order'), t('เวลารับเงิน', 'Paid at'), t('วิธีชำระ', 'Payment'), t('สถานะ', 'Status'), t('ยอด', 'Amount')]}>
            {data.records.map((r) => (
              <tr key={r.code}>
                <td>{r.code}</td><td>{time(r.paid_at, lang)}</td><td>{t(PAYMENTS[r.payment])}</td>
                <td>{t(STATUS[r.status])}</td><td>{baht(r.total)}</td>
              </tr>
            ))}
          </Table>
          {!data.records.length && <p className="muted empty">{t('ยังไม่มีคำสั่งซื้อที่รับเงินในช่วงวันที่นี้', 'No paid orders in this period')}</p>}
        </>
      )}
    </>
  );
}
