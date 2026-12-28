// เรื่องแจ้งเคลมประกันจากลูกค้า
import { Table } from '../../components/Table.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { time } from '../../lib/format.js';
import { CLAIM_DONE, CLAIM_STATUS } from '../../../../shared/catalog.js';
import { ask } from '../../components/dialog.js';

export default function Claims({ handle }) {
  const { lang, t } = useLang();
  const [claims, reload] = useData('/api/admin/claims', handle);

  async function save(e, id) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (CLAIM_DONE.includes(data.status) && !await ask({ title: t('ปิดเรื่องนี้?', 'Close this claim?'), message: t('ปิดเรื่องแล้วแก้ไขไม่ได้อีก', 'A closed claim cannot be edited again.') })) return;
    try {
      await api(`/api/admin/claims/${id}`, data);
    } catch (err) {
      handle(err);
    }
    reload();
  }

  if (claims && !claims.length) return <p className="panel muted empty">{t('ยังไม่มีเรื่องแจ้งเคลม', 'No claims yet')}</p>;
  return (
    <Table heads={[t('คำสั่งซื้อ / เวลา', 'Order / time'), t('ลูกค้า', 'Customer'), t('สินค้าและอาการ', 'Product and fault'), t('สถานะและข้อความถึงลูกค้า', 'Status and note to customer')]}>
      {claims?.map((c) => (
        <tr key={c.id}>
          <td>{c.code}<br /><small className="muted">{time(c.created_at, lang)}</small></td>
          <td>{c.customer}<br />{c.phone}</td>
          <td>
            <b>{c.product}</b><br />{c.detail}
            {c.photos.length > 0 && (
              <div className="gallery">
                {c.photos.map((id, i) => (
                  <a key={id} href={`/api/admin/claim-photos/${id}`} target="_blank" rel="noreferrer">
                    <img src={`/api/admin/claim-photos/${id}`} alt={t(`รูปอาการเสีย ${i + 1}`, `Fault photo ${i + 1}`)} />
                  </a>
                ))}
              </div>
            )}
          </td>
          <td>
            {CLAIM_DONE.includes(c.status) ? <>{t(CLAIM_STATUS[c.status])}<br /><small>{c.note}</small></> : (
              <form className="toolbar" onSubmit={(e) => save(e, c.id)} key={`${c.status}|${c.note}`}>
                <select name="status" defaultValue={c.status}>
                  {Object.entries(CLAIM_STATUS).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
                </select>
                <input name="note" defaultValue={c.note} maxLength="500" placeholder={t('ข้อความถึงลูกค้า', 'Note to customer')} />
                <button>{t('บันทึก', 'Save')}</button>
              </form>
            )}
          </td>
        </tr>
      ))}
    </Table>
  );
}
