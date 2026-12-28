// หมวดหมู่สินค้า: เพิ่มหมวด เปิด/ปิด และจัดการสินค้าในหมวด (เปิดขาย สต็อก ย้ายเข้า)
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CategoryIcon from '../../components/CategoryIcon.jsx';
import Switch from '../../components/Switch.jsx';
import { Table } from '../../components/Table.jsx';
import { ask } from '../../components/dialog.js';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';
import { CATEGORIES, GROUPS, ICONS, setCategories } from '../../../../shared/catalog.js';
import ProductEditor from './ProductEditor.jsx';
import StockDialog from './StockDialog.jsx';

function IconPicker({ value, onChange }) {
  const { t } = useLang();
  return (
    <div className="icon-picker" role="group" aria-label={t('ไอคอน', 'Icon')}>
      {ICONS.map((icon) => (
        <button type="button" key={icon} className={icon === value ? 'on' : ''} aria-pressed={icon === value}
          aria-label={icon} onClick={() => onChange(icon)}><CategoryIcon category={icon} size={22} /></button>
      ))}
    </div>
  );
}

// ฟอร์มชื่อและไอคอน ใช้ทั้งเพิ่มและแก้ไข
function CategoryForm({ category, save, cancel }) {
  const { t } = useLang();
  const [icon, setIcon] = useState(category?.icon ?? 'gear');

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    const ok = await save({ ...Object.fromEntries(new FormData(form)), icon });
    if (ok && !category) {
      form.reset();
      setIcon('gear');
    }
  }

  return (
    <form className="panel category-form" onSubmit={submit}>
      <h3>{category ? t(`แก้ไขหมวด ${category.th}`, `Edit ${category.en}`) : t('➕ เพิ่มหมวดหมู่ใหม่', '➕ New category')}</h3>
      <label>{t('ชื่อภาษาไทย', 'Thai name')}<input name="th" required maxLength="40" defaultValue={category?.th} placeholder={t('เช่น หูฟัง', 'e.g. หูฟัง')} /></label>
      <label>{t('ชื่อภาษาอังกฤษ', 'English name')}<input name="en" maxLength="40" defaultValue={category?.en} placeholder="Headphones" /></label>
      <label className="wide">{t('กลุ่มในเมนูหน้าร้าน', 'Group in the shop menu')}
        <select name="group" defaultValue={category?.group ?? 'peripheral'}>
          {Object.entries(GROUPS).map(([id, name]) => <option key={id} value={id}>{t(name)}</option>)}
        </select>
      </label>
      <div className="wide"><small className="muted">{t('เลือกไอคอน', 'Pick an icon')}</small><IconPicker value={icon} onChange={setIcon} /></div>
      <div className="wide actions">
        <button>{category ? t('บันทึก', 'Save') : t('เพิ่มหมวด', 'Add category')}</button>
        {cancel && <button type="button" className="secondary" onClick={cancel}>{t('ยกเลิก', 'Cancel')}</button>}
      </div>
    </form>
  );
}

// เลือกสินค้าจากหมวดอื่นย้ายเข้ามา
function MoveIn({ target, products, move }) {
  const { t } = useLang();
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState([]);
  const found = products.filter((p) => p.category !== target &&
    `${p.sku} ${p.name} ${p.brand}`.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id) => setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <details className="panel move-in">
      <summary>{t('📥 ย้ายสินค้าจากหมวดอื่นเข้ามา', '📥 Move products in from other categories')}</summary>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('ค้นหาสินค้า', 'Search products')}
        placeholder={t('ค้นหา SKU ชื่อ หรือแบรนด์', 'Search SKU, name or brand')} />
      <div className="move-list">
        {found.map((p) => (
          <label key={p.id}>
            <input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} />
            <span>{p.name}<small className="muted">{p.sku} · {t(CATEGORIES[p.category])}</small></span>
          </label>
        ))}
        {!found.length && <p className="muted">{t('ไม่พบสินค้า', 'Nothing found')}</p>}
      </div>
      <button type="button" disabled={!picked.length} onClick={async () => { if (await move(picked)) setPicked([]); }}>
        {t(`ย้ายเข้าหมวดนี้ (${picked.length})`, `Move here (${picked.length})`)}
      </button>
    </details>
  );
}

export default function Categories({ handle, toast }) {
  const { t } = useLang();
  const [categories, reloadCategories] = useData('/api/admin/categories', handle);
  const [products, reloadProducts] = useData('/api/admin/products', handle);
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(null); // key ของหมวดที่กำลังแก้ชื่อ
  const [product, setProduct] = useState(null); // {category} = สินค้าใหม่, {id} = สินค้าที่แก้
  const [adjusting, setAdjusting] = useState(null);

  const open = categories?.find((c) => c.key === params.get('cat'));
  const inside = products?.filter((p) => p.category === open?.key) ?? [];
  const current = product?.id ? products?.find((p) => p.id === product.id) : product;
  const target = products?.find((p) => p.id === adjusting);
  const panel = useRef(null);
  // เลือกหมวดแล้วเลื่อนลงไปที่รายการสินค้า
  useEffect(() => { panel.current?.scrollIntoView({ behavior: 'smooth' }); }, [open?.key]);

  // โหลดใหม่ทั้งตารางและรายชื่อหมวดที่เมนูอื่นใช้
  const refresh = async () => {
    await api('/api/categories').then(setCategories).catch(handle);
    await Promise.all([reloadCategories(), reloadProducts()]);
  };

  async function run(fn, message) {
    try {
      await fn();
    } catch (err) {
      handle(err);
      return false;
    }
    await refresh();
    toast(message);
    return true;
  }

  const url = (key) => `/api/admin/categories/${encodeURIComponent(key)}`;
  const show = (key) => setParams(key ? { cat: key } : {}, { replace: true });

  async function toggleCategory(c) {
    if (c.active && c.selling > 0 && !await ask({
      title: t(`ปิดหมวด ${c.th}?`, `Close ${c.en}?`),
      message: t(`สินค้า ${c.selling} รายการจะหายจากหน้าร้านจนกว่าจะเปิดใหม่`, `${c.selling} products will disappear from the shop until you reopen it.`),
      ok: t('ปิดหมวด', 'Close category'), danger: true,
    })) return;
    run(() => api(url(c.key), { active: !c.active }, 'PUT'),
      c.active ? t('ปิดหมวดแล้ว', 'Category closed') : t('เปิดหมวดแล้ว', 'Category opened'));
  }

  return (
    <>
      {editing ? (
        <CategoryForm key={editing} category={categories.find((c) => c.key === editing)} cancel={() => setEditing(null)}
          save={async (data) => {
            const ok = await run(() => api(url(editing), data, 'PUT'), t('บันทึกแล้ว', 'Saved'));
            if (ok) setEditing(null);
            return ok;
          }} />
      ) : (
        <CategoryForm key="new" save={(data) => run(() => api('/api/admin/categories', data), t('เพิ่มหมวดแล้ว', 'Category added'))} />
      )}

      <Table heads={[t('หมวด', 'Category'), t('สินค้า', 'Products'), t('สต็อกรวม', 'Total stock'), t('หน้าร้าน', 'In shop'), t('จัดการ', 'Actions')]}>
        {categories?.map((c) => (
          <tr key={c.key} className={c.key === open?.key ? 'picked' : ''}>
            <td><span className="category-name"><CategoryIcon category={c.icon} /><b>{t(c)}</b></span></td>
            <td>{c.products}{c.sold_out > 0 && <> <span className="tag cancelled">{t(`หมด ${c.sold_out}`, `${c.sold_out} sold out`)}</span></>}</td>
            <td>{c.stock}</td>
            <td>
              <Switch on={c.active} name={t(c)} label={c.active ? t('เปิด', 'Open') : t('ปิด', 'Closed')} onClick={() => toggleCategory(c)} />
            </td>
            <td className="actions">
              <button onClick={() => show(c.key === open?.key ? '' : c.key)}>{t('จัดการสินค้า', 'Products')}</button>
              <button className="secondary" onClick={() => { setEditing(c.key); window.scrollTo(0, 0); }}>{t('แก้ชื่อ', 'Rename')}</button>
              {!c.builtin && !c.products && (
                <button className="secondary" onClick={async () => await ask({ title: t(`ลบหมวด ${c.th}?`, `Delete ${c.en}?`), ok: t('ลบ', 'Delete'), danger: true }) &&
                  run(() => api(url(c.key), {}, 'DELETE'), t('ลบหมวดแล้ว', 'Category deleted'))}>{t('ลบ', 'Delete')}</button>
              )}
            </td>
          </tr>
        ))}
      </Table>

      {open && (
        <section className="category-products" ref={panel}>
          <div className="section-head">
            <h2>{t(open)} ({inside.length})</h2>
            <button onClick={() => setProduct({ category: open.key })}>+ {t('เพิ่มสินค้าใหม่ในหมวดนี้', 'New product here')}</button>
          </div>
          {!open.active && <p className="hint">{t('หมวดนี้ปิดอยู่ ลูกค้าไม่เห็นและสั่งสินค้าในหมวดนี้ไม่ได้', 'This category is closed: customers cannot see or order its products.')}</p>}
          {inside.length > 0 && (
            <Table heads={[t('สินค้า', 'Product'), t('ราคา', 'Price'), t('สต็อก', 'Stock'), t('ขายรายตัว', 'On sale'), t('จัดการ', 'Actions')]}>
              {inside.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.name}</b><br /><small className="muted">{p.sku}</small></td>
                  <td>{baht(p.sale_price ?? p.price)}</td>
                  <td><span className={`tag ${p.stock ? 'paid' : 'cancelled'}`}>{p.stock}</span></td>
                  <td>
                    <Switch on={p.active} name={p.name} label={p.active ? t('เปิด', 'On') : t('ปิด', 'Off')}
                      onClick={() => run(() => api(`/api/admin/products/${p.id}/active`, { active: !p.active }, 'PUT'),
                        p.active ? t('ปิดการขายแล้ว', 'Hidden') : t('เปิดขายแล้ว', 'On sale'))} />
                  </td>
                  <td className="actions">
                    <button className="secondary" onClick={() => setAdjusting(p.id)}>{t('ปรับสต็อก', 'Stock')}</button>
                    <button className="secondary" onClick={() => setProduct({ id: p.id })}>{t('แก้ไข / ย้ายหมวด', 'Edit / move')}</button>
                  </td>
                </tr>
              ))}
            </Table>
          )}
          {products && !inside.length && <p className="muted empty">{t('ยังไม่มีสินค้าในหมวดนี้ เพิ่มใหม่ หรือย้ายเข้ามาด้านล่าง', 'No products yet. Add one, or move some in below.')}</p>}
          {products && (
            <MoveIn key={open.key} target={open.key} products={products}
              move={(ids) => run(() => api(`${url(open.key)}/products`, { ids }), t('ย้ายสินค้าแล้ว', 'Products moved'))} />
          )}
        </section>
      )}

      {current && (
        <ProductEditor key={current.id ?? 'new'} product={current} products={products} handle={handle} reload={reloadProducts}
          close={() => { setProduct(null); refresh(); }}
          saved={async (id) => { await refresh(); if (id) setProduct({ id }); }} />
      )}
      {target && (
        <StockDialog product={target} handle={handle} close={() => setAdjusting(null)}
          done={async () => { await refresh(); toast(t('ปรับสต็อกแล้ว', 'Stock adjusted')); }} />
      )}
    </>
  );
}
