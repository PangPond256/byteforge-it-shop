// บัญชีลูกค้า คนที่ลืมรหัสอยู่บนสุด
import { useState } from 'react';
import { Table } from '../../components/Table.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { time } from '../../lib/format.js';
import { ask } from '../../components/dialog.js';

export default function Members({ handle, onChange }) {
  const { lang, t } = useLang();
  const [members, reload] = useData('/api/admin/members', handle);
  const [q, setQ] = useState('');
  const [issued, setIssued] = useState(null); // รหัสชั่วคราวที่เพิ่งออก แสดงครั้งเดียว
  const list = members?.filter((m) => `${m.username ?? ''} ${m.name} ${m.phone ?? ''}`.toLowerCase().includes(q.toLowerCase()));

  async function issue(m) {
    const who = m.username || m.phone;
    if (!await ask({
      title: t(`ยืนยันแล้วว่าผู้ขอคือเจ้าของบัญชี ${who}?`, `Have you checked that the person owns account ${who}?`),
      message: t('โทรกลับเบอร์ในบัญชี หรือสอบถามเลขคำสั่งซื้อ\nรหัสเดิมจะใช้ไม่ได้ และบัญชีจะออกจากระบบทุกเครื่อง',
        'Call the number on the account, or ask for an order number.\nThe old password stops working and the account is signed out everywhere.'),
      ok: t('ออกรหัสชั่วคราว', 'Issue password'), danger: true,
    })) return;
    try {
      setIssued({ who, ...await api(`/api/admin/members/${m.id}/temp-password`, {}) });
      window.scrollTo(0, 0);
    } catch (err) {
      handle(err);
    }
    reload();
    onChange?.();
  }

  return (
    <>
      {issued && (
        <div className="panel temp-password" role="status">
          <p>{t('รหัสผ่านชั่วคราวของ', 'Temporary password for')} <b>{issued.who}</b></p>
          <p><code>{issued.password}</code></p>
          <p className="muted">{t(`แจ้งลูกค้าตอนนี้เลย รหัสนี้แสดงครั้งเดียว ใช้ได้ถึง ${time(issued.expiresAt, lang)} และลูกค้าต้องตั้งรหัสใหม่เมื่อเข้าสู่ระบบ`,
            `Tell the customer now: it is shown only once, works until ${time(issued.expiresAt, lang)}, and they must choose a new one after signing in.`)}</p>
          <button type="button" className="secondary" onClick={() => setIssued(null)}>{t('แจ้งแล้ว ปิด', 'Done, hide it')}</button>
        </div>
      )}
      <div className="toolbar">
        <input type="search" placeholder={t('ค้นหาชื่อผู้ใช้ ชื่อ หรือเบอร์โทร', 'Search username, name or phone')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Table heads={[t('บัญชี', 'Account'), t('ติดต่อ', 'Contact'), t('คำสั่งซื้อ', 'Orders'), t('รหัสผ่าน', 'Password')]}>
        {list?.map((m) => (
          <tr key={m.id}>
            <td><b>{m.username || m.phone}</b><br /><small className="muted">{t('สมัคร', 'Joined')} {time(m.created_at, lang)}</small></td>
            <td>{m.name || <span className="muted">{t('ยังไม่ใส่ชื่อ', 'No name')}</span>}<br />{m.phone || <span className="muted">{t('ไม่มีเบอร์', 'No phone')}</span>}</td>
            <td>{m.orders}{m.last_code && <><br /><small className="muted">{t('ล่าสุด', 'Latest')} {m.last_code}</small></>}</td>
            <td>
              {m.reset_requested_at && <div><span className="tag pending">{t('ขอรหัสใหม่', 'Asked for a reset')}</span><br /><small className="muted">{time(m.reset_requested_at, lang)}</small></div>}
              {m.must_change_password && <div><small className="muted">{new Date(m.temp_password_expires) < new Date()
                ? t('รหัสชั่วคราวหมดอายุ', 'Temporary password expired') : t('รอลูกค้าตั้งรหัสใหม่', 'Waiting for a new password')}</small></div>}
              <button type="button" className={m.reset_requested_at ? '' : 'secondary'} onClick={() => issue(m)}>{t('ออกรหัสชั่วคราว', 'Temporary password')}</button>
            </td>
          </tr>
        ))}
      </Table>
      {list && !list.length && <p className="muted empty">{t('ไม่พบสมาชิก', 'No members found')}</p>}
    </>
  );
}
