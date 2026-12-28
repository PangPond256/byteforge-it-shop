// แชร์ชุดคอมเป็นลิงก์ และพิมพ์ใบเสนอราคา
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';
import { CATEGORIES } from '../../../shared/catalog.js';

export default function BuildActions({ parts, warnings }) {
  const { lang, t } = useLang();
  const [copied, setCopied] = useState('');
  const link = `${window.location.origin}/build?parts=${parts.map((p) => p.id).join(',')}`;
  const total = parts.reduce((s, p) => s + p.price, 0);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(t('คัดลอกลิงก์แล้ว', 'Link copied'));
    } catch {
      // เบราว์เซอร์ไม่ให้คัดลอก (เช่น เปิดผ่าน http บนมือถือ) แสดงลิงก์ให้คัดลอกเอง
      setCopied(link);
    }
  }

  return (
    <div className="build-actions">
      <button type="button" className="secondary" onClick={copy}>🔗 {t('คัดลอกลิงก์ชุดนี้', 'Copy link to this build')}</button>
      <button type="button" className="secondary" onClick={() => window.print()}>🖨️ {t('พิมพ์ใบเสนอราคา / บันทึก PDF', 'Print quotation / save PDF')}</button>
      {copied && <small className="muted">{copied}</small>}
      {createPortal(
        <div className="quote">
          <h1>ByteForge</h1>
          <h2>{t('ใบเสนอราคาชุดคอมพิวเตอร์', 'PC build quotation')}</h2>
          <p>{t('วันที่', 'Date')} {new Date().toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'long' })}</p>
          <table>
            <thead><tr><th>{t('ชิ้นส่วน', 'Part')}</th><th>{t('รุ่น', 'Model')}</th><th>{t('ราคา', 'Price')}</th></tr></thead>
            <tbody>{parts.map((p) => <tr key={p.id}><td>{t(CATEGORIES[p.category])}</td><td>{p.name} ({p.sku})</td><td>{baht(p.price)}</td></tr>)}</tbody>
            <tfoot><tr><th colSpan="2">{t('รวม (ไม่รวมค่าส่ง)', 'Total (before shipping)')}</th><th>{baht(total)}</th></tr></tfoot>
          </table>
          {warnings.map((w) => <p key={w}>⚠️ {w}</p>)}
          <p><small>{t('ราคาและสต็อก ณ วันที่ออกเอกสาร อาจเปลี่ยนแปลงได้ เอกสารนี้ไม่ใช่ใบกำกับภาษี', 'Prices and stock as of this date and subject to change. This is not a tax invoice.')}</small></p>
          <p><small>{link}</small></p>
        </div>, document.body)}
    </div>
  );
}
