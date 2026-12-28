// ใบนับสต็อกสำหรับพิมพ์ให้คนคลังเขียนด้วยมือ (ไม่แสดงยอดในระบบ เพื่อให้นับจริง)
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../../i18n.jsx';
import { CATEGORIES } from '../../../../shared/catalog.js';

export default function CountSheet({ products, close }) {
  const { lang, t } = useLang();
  useEffect(() => {
    const escape = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [close]);
  const groups = Object.groupBy(products, (p) => p.category);
  const today = new Date().toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'long' });

  return createPortal(
    <div className="receipt-view" role="dialog" aria-modal="true" aria-label={t('ใบนับสต็อก', 'Stock count sheet')}>
      <div className="receipt-sheet count-sheet">
        <div className="receipt-tools">
          <button type="button" onClick={() => window.print()}>🖨️ {t('พิมพ์ / บันทึก PDF', 'Print / save PDF')}</button>
          <button type="button" className="secondary" autoFocus onClick={close}>{t('ปิด', 'Close')}</button>
        </div>
        <h2>ByteForge — {t('ใบนับสต็อก', 'Stock count sheet')}</h2>
        <p>{t('วันที่พิมพ์', 'Printed')} {today} · {t(`ทั้งหมด ${products.length} รายการ`, `${products.length} items`)}</p>
        <p>{t('วันที่นับ', 'Counted on')} ____________ &nbsp; {t('ผู้นับ', 'Counted by')} ______________________ &nbsp; {t('ผู้ตรวจ', 'Checked by')} ______________________</p>
        {Object.entries(groups).map(([category, list]) => (
          <table key={category}>
            <thead>
              <tr><th colSpan="4" className="group">{t(CATEGORIES[category])} ({list.length})</th></tr>
              <tr><th>SKU</th><th>{t('สินค้า', 'Product')}</th><th>{t('นับได้', 'Counted')}</th><th>{t('หมายเหตุ', 'Note')}</th></tr>
            </thead>
            <tbody>{list.map((p) => <tr key={p.id}><td>{p.sku}</td><td>{p.name}</td><td /><td /></tr>)}</tbody>
          </table>
        ))}
      </div>
    </div>, document.body);
}
