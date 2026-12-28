import { useEffect, useState } from 'react';
import { Table } from '../../components/Table.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { time } from '../../lib/format.js';

// เหตุผลที่ระบบบันทึกเองเก็บเป็นภาษาไทย จึงแปลตอนแสดง
const reasonEn = (reason) => [['ขาย ', 'Sale '], ['ยกเลิก ', 'Cancelled '], ['ยอดยกมา', 'Opening balance'],
  ['ปรับตามผลนับคลัง', 'Stock count adjustment'], ['สต็อกเริ่มต้น', 'Opening stock']]
  .reduce((text, [th, en]) => (text.startsWith(th) ? en + text.slice(th.length) : text), reason);

export default function Moves({ handle }) {
  const { lang, t } = useLang();
  const [moves] = useData('/api/admin/moves', handle);
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(30);
  useEffect(() => setShown(30), [q]);
  const list = moves?.filter((m) => `${m.sku} ${m.name} ${m.reason}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="toolbar">
        <input type="search" placeholder={t('ค้นหา SKU ชื่อสินค้า หรือเหตุผล', 'Search SKU, product or reason')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
    <Table className="moves" heads={[t('เวลา', 'Time'), 'SKU', t('สินค้า', 'Product'), t('เปลี่ยนแปลง', 'Change'), t('เหตุผล', 'Reason')]}>
      {list?.slice(0, shown).map((m) => (
        <tr key={m.id}>
          <td>{time(m.created_at, lang)}</td><td>{m.sku}</td><td>{m.name}</td>
          <td><span className={`tag ${m.change > 0 ? 'paid' : 'cancelled'}`}>{m.change > 0 ? '+' : ''}{m.change}</span></td><td>{lang === 'en' ? reasonEn(m.reason) : m.reason}</td>
        </tr>
      ))}
    </Table>
      {list?.length > shown && (
        <button className="secondary show-more" onClick={() => setShown(shown + 30)}>
          {t(`แสดงเพิ่ม (เหลืออีก ${list.length - shown} รายการ)`, `Show more (${list.length - shown} left)`)}
        </button>
      )}
      <p className="muted"><small>{t('แสดงและค้นหาได้ใน 100 รายการล่าสุด', 'Shows and searches the latest 100 entries')}</small></p>
      {list && !list.length && <p className="muted empty">{t('ไม่พบประวัติสต็อก', 'No stock history found')}</p>}
    </>
  );
}
