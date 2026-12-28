import { useState } from 'react';
import { Table } from '../../components/Table.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { time } from '../../lib/format.js';
import { EVENTS, describeEvent } from '../../../../shared/events.js';

const WHO = { admin: ['ผู้ดูแล', 'Admin'], customer: ['ลูกค้า', 'Customer'], system: ['ระบบ', 'System'] };

export default function Activity({ handle }) {
  const { lang, t } = useLang();
  const [events] = useData('/api/admin/events', handle);
  const [group, setGroup] = useState('');
  const list = events?.filter((e) => !group || EVENTS[e.kind]?.group === group);
  const GROUPS = [['', t('ทั้งหมด', 'All')], ['product', t('สินค้าและสต็อก', 'Products & stock')],
    ['order', t('คำสั่งซื้อ', 'Orders')], ['claim', t('เคลม', 'Claims')], ['member', t('สมาชิก', 'Members')]];

  return (
    <>
      <div className="tabs">
        {GROUPS.map(([key, label]) => (
          <button key={key} className={key === group ? 'on' : ''} aria-pressed={key === group} onClick={() => setGroup(key)}>{label}</button>
        ))}
      </div>
      <Table heads={[t('เวลา', 'Time'), t('โดย', 'By'), t('เหตุการณ์', 'Event'), t('รายละเอียด', 'Details')]}>
        {list?.map((e) => {
          const { icon, title, text } = describeEvent(e, lang);
          return (
            <tr key={e.id}>
              <td>{time(e.created_at, lang)}</td><td>{t(...WHO[e.actor])}</td>
              <td><span aria-hidden="true">{icon} </span>{title}</td><td>{text}</td>
            </tr>
          );
        })}
      </Table>
      {list && !list.length && <p className="muted empty">{t('ยังไม่มีบันทึก', 'No activity yet')}</p>}
      <p className="muted"><small>{t('แสดง 300 รายการล่าสุด', 'Showing the latest 300 entries')}</small></p>
    </>
  );
}
