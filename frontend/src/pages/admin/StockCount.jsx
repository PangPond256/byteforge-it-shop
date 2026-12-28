import { useState } from 'react';
import DropZone from '../../components/DropZone.jsx';
import { Table } from '../../components/Table.jsx';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { downloadCsv, parseCounts } from '../../lib/csv.js';
import { CATEGORIES } from '../../../../shared/catalog.js';
import CountSheet from './CountSheet.jsx';
import { ask } from '../../components/dialog.js';

export default function StockCount({ handle, toast }) {
  const { t } = useLang();
  const [rows, setRows] = useState(null);
  const [notes, setNotes] = useState([]);
  const [fileName, setFileName] = useState('');
  const [printing, setPrinting] = useState(null); // รายการสำหรับใบนับกระดาษ

  const sheet = () => api('/api/admin/stock-sheet');

  async function template() {
    try {
      const products = await sheet();
      if (!products.length) return toast(t('ยังไม่มีสินค้าให้ตรวจนับ', 'There are no products to count yet'));
      downloadCsv('stock_count.csv', ['sku', 'name', 'category', 'counted'],
        products.map((p) => [p.sku, p.name, t(CATEGORIES[p.category]), '']));
    } catch (e) {
      handle(e);
    }
  }

  async function paper() {
    try {
      const products = await sheet();
      if (!products.length) return toast(t('ยังไม่มีสินค้าให้ตรวจนับ', 'There are no products to count yet'));
      setPrinting(products);
    } catch (e) {
      handle(e);
    }
  }

  async function upload([file]) {
    try {
      const { counts, bad } = parseCounts(await file.text());
      const system = await sheet();
      const found = system.filter((p) => counts.has(p.sku))
        .map((p) => ({ ...p, expected: p.stock + p.reserved, counted: counts.get(p.sku) }));
      const known = new Set(system.map((p) => p.sku));
      const unknown = [...counts.keys()].filter((s) => !known.has(s));
      const missing = system.length - found.length;
      setNotes([
        bad.length && t(`อ่านไม่ได้ บรรทัดที่ ${bad.join(', ')}`, `Unreadable lines: ${bad.join(', ')}`),
        unknown.length && t(`ไม่มี SKU ในระบบ: ${unknown.join(', ')}`, `Unknown SKUs: ${unknown.join(', ')}`),
        missing && t(`สินค้าในระบบที่ไม่อยู่ในไฟล์ ${missing} รายการ (จะไม่ถูกปรับ)`, `${missing} products are not in the file (left unchanged)`),
      ].filter(Boolean));
      setFileName(file.name);
      setRows(found.sort((a, b) => Math.abs(b.counted - b.expected) - Math.abs(a.counted - a.expected)));
    } catch (err) {
      handle(err);
    }
  }

  const diffs = rows?.filter((r) => r.counted !== r.expected) ?? [];
  const short = diffs.filter((r) => r.counted < r.expected).length;

  async function apply() {
    if (!await ask({ title: t(`ปรับสต็อก ${diffs.length} รายการตามผลนับ?`, `Adjust ${diffs.length} items to the counted quantity?`) })) return;
    try {
      await api('/api/admin/stock-count',
        { items: diffs.map(({ id, expected, counted }) => ({ id, expected, counted })) });
      toast(t('ปรับสต็อกแล้ว', 'Stock adjusted'));
      setRows(null);
    } catch (e) {
      handle(e);
    }
  }

  const steps = [
    [t('ดาวน์โหลดใบนับ', 'Download the sheet'), t('ได้ไฟล์เปิดด้วย Excel มีรหัสและชื่อสินค้าครบทุกรายการ', 'An Excel-friendly file listing every product')],
    [t('นับของจริง', 'Count the shelves'), t('ให้คนคลังกรอกจำนวนที่นับได้ในช่อง counted แล้วบันทึกเป็น CSV', 'Fill in the counted column and save as CSV')],
    [t('อัปโหลดและตรวจผล', 'Upload and review'), t('ระบบชี้รายการที่ไม่ตรง คุณกดยืนยันก่อนจึงปรับสต็อก', 'Differences are listed; nothing changes until you confirm')],
  ];

  return (
    <>
      <div className="panel explain">
        <b>{t('หน้านี้มีไว้ทำอะไร?', 'What is this for?')}</b>
        <p>{t('ตรวจว่าของในคลังจริงตรงกับตัวเลขในระบบหรือไม่ เพื่อจับของหาย ของเกิน หรือบันทึกผิด ควรทำเป็นรอบ เช่น ทุกสิ้นเดือน',
          'It checks that the shelves match the system, to catch missing, extra or wrongly recorded stock. Do it regularly, for example monthly.')}</p>
        <small className="muted">{t('จำนวนที่ควรมีบนชั้น = พร้อมขาย + ลูกค้าสั่งแล้วแต่ยังไม่ได้ส่ง', 'Expected on the shelf = available + ordered but not yet shipped')}</small>
      </div>
      <ol className="steps">
        {steps.map(([title, text], i) => (
          <li key={title} className="panel">
            <i>{i + 1}</i><b>{title}</b><small className="muted">{text}</small>
            {i === 0 && <button className="secondary" onClick={template}>⬇ {t('ดาวน์โหลดใบนับ', 'Download sheet')}</button>}
            {i === 0 && <button className="secondary" onClick={paper}>🖨️ {t('พิมพ์ใบนับ', 'Print sheet')}</button>}
            {i === 2 && (
              <DropZone accept=".csv,.txt" onFiles={upload}>
                <b>⬆ {t('ลากไฟล์ CSV มาวาง หรือกดเลือก', 'Drop the CSV or click')}</b>
              </DropZone>
            )}
          </li>
        ))}
      </ol>
      {printing && <CountSheet products={printing} close={() => setPrinting(null)} />}
      {notes.map((n) => <p key={n} className="stock low">{n}</p>)}
      {rows && (
        <>
          <p className={diffs.length ? 'error' : 'success'}>
            {fileName}: {t(`ตรวจ ${rows.length} รายการ ตรง ${rows.length - diffs.length} · ขาด ${short} · เกิน ${diffs.length - short}`,
              `${rows.length} checked, ${rows.length - diffs.length} match · ${short} short · ${diffs.length - short} over`)}
          </p>
          <Table heads={['SKU', t('สินค้า', 'Product'), t('พร้อมขาย', 'Available'), t('จองรอส่ง', 'Reserved'), t('ควรมี', 'Expected'), t('นับได้', 'Counted'), t('ส่วนต่าง', 'Difference')]}>
            {rows.map((r) => (
              <tr key={r.id} className={r.counted !== r.expected ? 'diff' : ''}>
                <td>{r.sku}</td><td>{r.name}</td><td>{r.stock}</td><td>{r.reserved}</td>
                <td>{r.expected}</td><td>{r.counted}</td>
                <td>{r.counted > r.expected ? '+' : ''}{r.counted - r.expected}</td>
              </tr>
            ))}
          </Table>
          <p><button disabled={!diffs.length} onClick={apply}>{t('ปรับสต็อกตามผลนับ', 'Adjust stock to the count')}</button></p>
        </>
      )}
    </>
  );
}
