// คูปองในตะกร้า: แสดงคูปองที่ร้านประกาศ กดใช้ได้ หรือพิมพ์รหัสเอง
import { useEffect, useState } from 'react';
import { useLang } from '../i18n.jsx';
import { api } from '../lib/api.js';
import { baht } from '../lib/format.js';
import { couponLabel } from '../../../shared/coupon.js';

export default function CouponBox({ rows, subtotal, applied, setApplied }) {
  const { lang, t } = useLang();
  const [offers, setOffers] = useState([]);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api('/api/coupons').then(setOffers).catch(() => {}); }, []);
  const items = JSON.stringify(rows.map(({ id, qty }) => ({ id, qty })));

  async function use(value) {
    setError('');
    try {
      setApplied(await api('/api/coupons/check', { code: value, items: JSON.parse(items) }));
    } catch (e) {
      setApplied(null);
      setError(e.message);
    }
  }
  // ตะกร้าเปลี่ยน ส่วนลดต้องคิดใหม่
  useEffect(() => { if (applied) use(applied.code); }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="panel coupons">
      <b>🎟️ {t('คูปองส่วนลด', 'Discount coupon')}</b>
      {offers.map((c) => {
        const more = c.min_total - subtotal;
        return (
          <div className="offer" key={c.code}>
            <span><b>{c.code}</b> {couponLabel(c, lang)}
              {more > 0 && <small className="muted"> · {t(`ซื้อเพิ่มอีก ${baht(more)}`, `add ${baht(more)} more`)}</small>}
            </span>
            <button type="button" className="secondary" disabled={more > 0 || applied?.code === c.code} onClick={() => use(c.code)}>
              {applied?.code === c.code ? t('ใช้อยู่', 'Applied') : t('ใช้', 'Use')}
            </button>
          </div>
        );
      })}
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); use(code); }}>
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength="20" required
          aria-label={t('รหัสคูปอง', 'Coupon code')} placeholder={t('มีรหัสคูปอง? พิมพ์ที่นี่', 'Have a code? Type it here')} />
        <button className="secondary">{t('ใช้รหัส', 'Apply')}</button>
        {applied && <button type="button" className="secondary" onClick={() => setApplied(null)}>{t('ไม่ใช้คูปอง', 'Remove')}</button>}
      </form>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
