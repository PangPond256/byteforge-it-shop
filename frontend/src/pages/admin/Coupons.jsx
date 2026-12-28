// คูปองส่วนลด
import { useState } from 'react';
import BulkSale from '../../components/BulkSale.jsx';
import { Table } from '../../components/Table.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { couponLabel } from '../../../../shared/coupon.js';
import { ask } from '../../components/dialog.js';

export default function Coupons({ handle, toast }) {
  const { lang, t } = useLang();
  const [coupons, reload] = useData('/api/admin/coupons', handle);
  const [type, setType] = useState('percent');

  async function run(fn, done) {
    try {
      await fn();
      if (done) toast(done);
    } catch (err) {
      handle(err);
    }
    reload();
  }

  function create(e) {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    data.public = form.public.checked;
    run(async () => {
      await api('/api/admin/coupons', data);
      form.reset();
      setType('percent');
    }, t('สร้างคูปองแล้ว', 'Coupon created'));
  }

  const url = (code) => `/api/admin/coupons/${encodeURIComponent(code)}`;
  const status = (c) => {
    if (!c.active) return t('ปิดใช้', 'Off');
    if (c.expired) return t('หมดอายุ', 'Expired');
    if (c.usage_limit > 0 && c.used >= c.usage_limit) return t('สิทธิ์หมด', 'Used up');
    return t('ใช้ได้', 'Active');
  };

  return (
    <>
      <BulkSale handle={handle} toast={toast} />
      <form className="panel coupon-form" onSubmit={create}>
        <h3>🎟️ {t('สร้างคูปอง', 'New coupon')}</h3>
        <label>{t('รหัส', 'Code')}<input name="code" required pattern="[A-Za-z0-9\-]{3,20}" maxLength="20" placeholder="NEWYEAR10" /></label>
        <label>{t('ชนิด', 'Type')}
          <select name="type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="percent">{t('ลดเป็น %', 'Percent off')}</option>
            <option value="baht">{t('ลดเป็นบาท', 'Baht off')}</option>
          </select>
        </label>
        <label>{type === 'percent' ? t('ลดกี่ %', 'Percent') : t('ลดกี่บาท', 'Baht')}<input name="value" type="number" required min="1" max={type === 'percent' ? 90 : undefined} /></label>
        {type === 'percent' && <label>{t('ลดสูงสุด (บาท, ว่าง = ไม่จำกัด)', 'Max discount (baht, empty = none)')}<input name="max_discount" type="number" min="0" /></label>}
        <label>{t('ซื้อขั้นต่ำ (บาท)', 'Minimum spend (baht)')}<input name="min_total" type="number" min="0" /></label>
        <label>{t('จำนวนสิทธิ์ (ว่าง = ไม่จำกัด)', 'Usage limit (empty = none)')}<input name="usage_limit" type="number" min="0" /></label>
        <label>{t('ใช้ได้ถึงวันที่ (ว่าง = ไม่หมดอายุ)', 'Valid until (empty = no expiry)')}<input name="expires_on" type="date" /></label>
        <label className="check"><input name="public" type="checkbox" defaultChecked /> {t('แสดงให้ลูกค้าเห็นในตะกร้า', 'Show to customers in the cart')}</label>
        <button>{t('สร้างคูปอง', 'Create coupon')}</button>
      </form>
      <Table heads={[t('รหัส', 'Code'), t('ส่วนลด', 'Discount'), t('ใช้แล้ว', 'Used'), t('หมดอายุ', 'Expires'), t('สถานะ', 'Status'), t('จัดการ', 'Actions')]}>
        {coupons?.map((c) => (
          <tr key={c.code}>
            <td><b>{c.code}</b>{!c.public && <><br /><small className="muted">{t('ไม่ประกาศ', 'Hidden')}</small></>}</td>
            <td>{couponLabel(c, lang)}</td>
            <td>{c.used}{c.usage_limit > 0 && ` / ${c.usage_limit}`}</td>
            <td>{c.expires_on ?? '—'}</td>
            <td>{status(c)}</td>
            <td>
              <button className="secondary" onClick={() => run(() => api(url(c.code), { active: !c.active }, 'PUT'))}>
                {c.active ? t('ปิดใช้', 'Turn off') : t('เปิดใช้', 'Turn on')}
              </button>
              {!c.used && <button className="secondary" onClick={async () => await ask({ title: t(`ลบคูปอง ${c.code}?`, `Delete coupon ${c.code}?`), ok: t('ลบ', 'Delete'), danger: true }) && run(() => api(url(c.code), {}, 'DELETE'))}>{t('ลบ', 'Delete')}</button>}
            </td>
          </tr>
        ))}
      </Table>
      {coupons && !coupons.length && <p className="muted empty">{t('ยังไม่มีคูปอง', 'No coupons yet')}</p>}
    </>
  );
}
