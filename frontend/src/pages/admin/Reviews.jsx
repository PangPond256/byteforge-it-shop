// รีวิวจากลูกค้า ซ่อน/แสดงได้ (ไม่ลบ)
import { stars } from '../../components/Rating.jsx';
import { Table } from '../../components/Table.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { time } from '../../lib/format.js';

export default function Reviews({ handle }) {
  const { lang, t } = useLang();
  const [reviews, reload] = useData('/api/admin/reviews', handle);

  async function toggle(r) {
    try {
      await api(`/api/admin/reviews/${r.id}`, { hidden: !r.hidden }, 'PUT');
    } catch (err) {
      handle(err);
    }
    reload();
  }

  if (reviews && !reviews.length) return <p className="panel muted empty">{t('ยังไม่มีรีวิว', 'No reviews yet')}</p>;
  return (
    <Table heads={[t('สินค้า', 'Product'), t('คะแนนและความเห็น', 'Rating and comment'), t('ผู้รีวิว', 'Reviewer'), t('หน้าร้าน', 'Visibility')]}>
      {reviews?.map((r) => (
        <tr key={r.id}>
          <td>{r.product}</td>
          <td><span className="rating">{stars(r.rating)}</span><br />{r.comment}</td>
          <td>{r.name}<br /><small className="muted">{r.code} · {time(r.created_at, lang)}</small></td>
          <td>
            {r.hidden ? t('ซ่อนอยู่', 'Hidden') : t('แสดงอยู่', 'Shown')}<br />
            <button className="secondary" onClick={() => toggle(r)}>{r.hidden ? t('แสดง', 'Show') : t('ซ่อน', 'Hide')}</button>
          </td>
        </tr>
      ))}
    </Table>
  );
}
