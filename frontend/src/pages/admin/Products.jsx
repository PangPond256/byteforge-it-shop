import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Table } from '../../components/Table.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';
import { CATEGORIES } from '../../../../shared/catalog.js';
import ProductEditor from './ProductEditor.jsx';
import StockDialog from './StockDialog.jsx';

export default function Products({ handle, toast }) {
  const { t } = useLang();
  const [products, reload] = useData('/api/admin/products', handle);
  const [editing, setEditing] = useState(null); // 0 = เพิ่มใหม่, เลข = id ที่แก้
  const [adjusting, setAdjusting] = useState(null);
  const [alert] = useData('/api/admin/stock-alert', handle);
  const level = alert?.level ?? 5;
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [params, setParams] = useSearchParams();
  const filter = params.get('filter') ?? 'all';

  const FILTERS = [
    ['all', t('ทั้งหมด', 'All'), () => true],
    ['out', t('สินค้าหมด', 'Sold out'), (p) => p.active && CATEGORIES[p.category]?.active !== false && !p.stock],
    ['low', t('ใกล้หมด', 'Low stock'), (p) => p.active && CATEGORIES[p.category]?.active !== false && p.stock > 0 && p.stock <= level],
    ['sale', t('ลดราคา', 'On sale'), (p) => p.sale_price != null],
    ['noimage', t('ไม่มีรูป', 'No photo'), (p) => !p.images.length],
    ['hidden', t('ปิดการขาย', 'Hidden'), (p) => !p.active],
  ];
  const match = (FILTERS.find(([key]) => key === filter) ?? FILTERS[0])[2];
  const list = products?.filter((p) => match(p) && (!category || p.category === category) &&
    `${p.sku} ${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase()));
  const [shown, setShown] = useState(30); // แสดงทีละชุด หน้าจะได้ไม่ยาวเกินไป
  useEffect(() => setShown(30), [q, category, filter]);
  const current = editing === 0 ? {} : products?.find((p) => p.id === editing);
  const target = products?.find((p) => p.id === adjusting);

  return (
    <>
      <div className="toolbar">
        <input type="search" placeholder={t('ค้นหา SKU ชื่อ หรือแบรนด์', 'Search SKU, name or brand')} value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label={t('หมวด', 'Category')} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t('ทุกหมวด', 'All categories')}</option>
          {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
        </select>
        <button onClick={() => setEditing(0)}>+ {t('เพิ่มสินค้า', 'Add product')}</button>
      </div>
      <div className="tabs">
        {FILTERS.map(([key, label, test]) => (
          <button key={key} className={key === filter ? 'on' : ''} aria-pressed={key === filter}
            onClick={() => setParams(key === 'all' ? {} : { filter: key }, { replace: true })}>
            {label} <b>{products?.filter(test).length ?? 0}</b>
          </button>
        ))}
      </div>
      <Table className="product-list" heads={[t('รูป', 'Image'), t('สินค้า', 'Product'), t('หมวด', 'Category'), t('ราคา', 'Price'), t('สต็อก', 'Stock'), t('สถานะ', 'Status'), '']}>
        {list?.slice(0, shown).map((p) => (
          <tr key={p.id}>
            <td>{p.images.length ? <img className="mini" src={`/api/images/${p.images[0]}`} alt="" /> : '—'}</td>
            <td><b>{p.name}</b><br /><small className="muted">{p.sku}</small></td>
            <td>{t(CATEGORIES[p.category])}</td>
            <td>{p.sale_price == null ? baht(p.price) : <><b className="price">{baht(p.sale_price)}</b><br /><s className="muted">{baht(p.price)}</s></>}</td>
            <td><span className={`tag ${p.stock === 0 ? 'cancelled' : p.stock <= level ? 'disputed' : 'paid'}`}>{p.stock}</span></td>
            <td>{p.active ? t('เปิดขาย', 'On sale') : t('ปิด', 'Hidden')}</td>
            <td className="actions">
              <button onClick={() => setEditing(p.id)}>{t('แก้ไข', 'Edit')}</button>
              <button className="secondary" onClick={() => setAdjusting(p.id)}>{t('ปรับสต็อก', 'Stock')}</button>
            </td>
          </tr>
        ))}
      </Table>
      {list?.length > shown && (
        <button className="secondary show-more" onClick={() => setShown(shown + 30)}>
          {t(`แสดงเพิ่ม (เหลืออีก ${list.length - shown} รายการ)`, `Show more (${list.length - shown} left)`)}
        </button>
      )}
      {list && !list.length && <p className="muted empty">{t('ไม่พบสินค้าตามตัวกรองนี้', 'No products match this filter')}</p>}
      {current && (
        <ProductEditor key={current.id ?? 'new'} product={current} products={products} handle={handle} reload={reload}
          close={() => setEditing(null)}
          saved={async (id) => { await reload(); if (id) setEditing(id); }} />
      )}
      {target && (
        <StockDialog product={target} handle={handle} close={() => setAdjusting(null)}
          done={async () => { await reload(); toast(t('ปรับสต็อกแล้ว', 'Stock adjusted')); }} />
      )}
    </>
  );
}
