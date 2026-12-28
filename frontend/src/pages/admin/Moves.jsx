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
  return (
    <Table heads={[t('เวลา', 'Time'), 'SKU', t('สินค้า', 'Product'), t('เปลี่ยนแปลง', 'Change'), t('เหตุผล', 'Reason')]}>
      {moves?.map((m) => (
        <tr key={m.id}>
          <td>{time(m.created_at, lang)}</td><td>{m.sku}</td><td>{m.name}</td>
          <td>{m.change > 0 ? '+' : ''}{m.change}</td><td>{lang === 'en' ? reasonEn(m.reason) : m.reason}</td>
        </tr>
      ))}
    </Table>
  );
}
