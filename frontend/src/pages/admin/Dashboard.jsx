import { Link } from 'react-router-dom';
import { Table } from '../../components/Table.jsx';
import { useLang } from '../../i18n.jsx';
import { baht } from '../../lib/format.js';

export default function Dashboard({ summary: s }) {
  const { t } = useLang();
  if (!s) return null;
  const soldOut = s.lowStock.filter((p) => !p.stock).length;
  // [จำนวน, ชื่องาน, ปุ่ม, ลิงก์] แสดงครบทุกงาน งานที่ไม่ค้างเป็นสีจาง
  const todo = [
    [s.slips, t('สลิปรอตรวจ', 'Slips to check'), t('ตรวจสลิป', 'Check slips'), '/admin/orders?status=slips'],
    [s.toShip, t('คำสั่งซื้อรอจัดส่ง', 'Orders to ship'), t('ไปจัดส่ง', 'Ship them'), '/admin/orders?status=ship'],
    [s.disputed, t('ลูกค้าแจ้งปัญหา', 'Problem reports'), t('ดูปัญหา', 'Review'), '/admin/orders?status=disputed'],
    [s.claims, t('เรื่องเคลมที่ยังเปิด', 'Open claims'), t('จัดการเคลม', 'Handle claims'), '/admin/claims'],
    [soldOut, t('สินค้าหมด ขายไม่ได้', 'Sold out'), t('เติมสต็อก', 'Restock'), '/admin/products?filter=out'],
  ];
  const stats = [
    [t('ยอดขาย (รับเป็นรายได้แล้ว)', 'Sales (released)'), baht(s.sales)],
    [t('เงินพักไว้ให้ลูกค้า', 'Money on hold'), baht(s.held)],
    [t('คำสั่งซื้อรอชำระ', 'Orders awaiting payment'), s.pending],
    [t('สินค้าที่เปิดขาย', 'Products on sale'), s.products],
  ];
  return (
    <>
      <h3>{t('ต้องทำ', 'To do')}</h3>
      <div className="todo">
        {todo.map(([n, name, action, to]) => (
          <Link key={to} to={to} className={n ? 'panel' : 'panel idle'}>
            <b>{n}</b><span>{name}</span><em>{n ? `${action} →` : t('✓ ไม่มีงานค้าง', '✓ Nothing waiting')}</em>
          </Link>
        ))}
      </div>

      <h3>{t('ตัวเลขร้าน', 'Shop numbers')}</h3>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="panel" key={label}><small>{label}</small><b>{value}</b></div>
        ))}
      </div>
      {s.mismatches.length ? (
        <p className="error">{t('พบสต็อกไม่ตรงกับประวัติ', 'Stock does not match history')}: {s.mismatches.map((m) => `${m.sku} (${m.stock} / ${m.ledger})`).join(', ')}</p>
      ) : (
        <p className="success">✓ {t('ตรวจอัตโนมัติ: สต็อกทุกรายการตรงกับประวัติการรับเข้า-ขายออก', 'Automatic check: every stock level matches its movement history')}</p>
      )}
      {s.lowStock.length > 0 && (
        <>
          <div className="section-head">
            <h3>{t(`ควรสั่งเติม (เหลือไม่เกิน ${s.alertAt})`, `Restock soon (${s.alertAt} or fewer)`)} · {s.lowStock.length}</h3>
            <Link to="/admin/service">{t('เปลี่ยนเกณฑ์', 'Change level')}</Link>
          </div>
          <Table heads={['SKU', t('สินค้า', 'Product'), t('คงเหลือ', 'Left')]}>
            {s.lowStock.map((p) => (
              <tr key={p.sku}><td>{p.sku}</td><td>{p.name}</td><td><span className={`tag ${p.stock ? 'disputed' : 'cancelled'}`}>{p.stock || t('หมด', 'Sold out')}</span></td></tr>
            ))}
          </Table>
        </>
      )}
    </>
  );
}
