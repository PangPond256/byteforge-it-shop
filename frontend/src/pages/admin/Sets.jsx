// จัดเซตคอมของร้าน
import { useState } from 'react';
import FormDialog from '../../components/FormDialog.jsx';
import { ask } from '../../components/dialog.js';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';
import { CATEGORIES } from '../../../../shared/catalog.js';
import { BUILD_SLOTS, checkBuild } from '../../../../shared/pcBuilder.js';

const price = (p) => p.sale_price ?? p.price;

function SetEditor({ set, products, handle, close, saved }) {
  const { lang, t } = useLang();
  const [form, setForm] = useState({
    name: set.name ?? '', name_en: set.name_en ?? '', note: set.note ?? '', note_en: set.note_en ?? '',
    parts: set.parts ?? {}, active: set.active ?? true,
  });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const chosen = {};
  for (const slot of BUILD_SLOTS) {
    const product = products.find((p) => p.id === Number(form.parts[slot]));
    if (product) chosen[slot] = product;
  }

  return (
    <FormDialog title={set.id ? t('แก้เซตคอม', 'Edit set') : t('เพิ่มเซตคอม', 'New set')} close={close} handle={handle}
      save={async () => {
        await api(set.id ? `/api/admin/sets/${set.id}` : '/api/admin/sets', form);
        await saved();
      }}>
      <div className="grid2">
        <label><span>{t('ชื่อเซต (ไทย)', 'Name (Thai)')}<i className="req">*</i></span><input required maxLength={80} {...bind('name')} /></label>
        <label>{t('ชื่อเซต (อังกฤษ)', 'Name (English)')}<input maxLength={80} {...bind('name_en')} /></label>
        <label>{t('คำอธิบาย (ไทย)', 'Note (Thai)')}<textarea rows="2" maxLength={200} {...bind('note')} /></label>
        <label>{t('คำอธิบาย (อังกฤษ)', 'Note (English)')}<textarea rows="2" maxLength={200} {...bind('note_en')} /></label>
        {BUILD_SLOTS.map((slot) => (
          <label key={slot}>{t(CATEGORIES[slot])}
            <select value={chosen[slot]?.id ?? ''} onChange={(e) => setForm({ ...form, parts: { ...form.parts, [slot]: Number(e.target.value) || undefined } })}>
              <option value="">{t('— ไม่ใส่ —', '— none —')}</option>
              {products.filter((p) => p.category === slot).map((p) => (
                <option key={p.id} value={p.id}>{p.name} · {baht(price(p))}{p.stock ? '' : t(' (หมด)', ' (sold out)')}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p><b>{t('ราคารวม', 'Total')} {baht(Object.values(chosen).reduce((sum, p) => sum + price(p), 0))}</b></p>
      {checkBuild(chosen, lang).map((w) => <p className="error" key={w}>⚠️ {w}</p>)}
      <label className="check"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
        {t('แสดงในหน้าร้าน', 'Show in the shop')}</label>
    </FormDialog>
  );
}

export default function Sets({ handle, toast }) {
  const { t } = useLang();
  const [sets, reload] = useData('/api/admin/sets', handle);
  const [products] = useData('/api/admin/products', handle);
  const [editing, setEditing] = useState(null); // {} = เพิ่มใหม่

  async function remove(set) {
    if (!(await ask({ title: t(`ลบเซต "${set.name}" ถาวร?`, `Permanently delete "${set.name}"?`), ok: t('ลบ', 'Delete'), danger: true }))) return;
    try {
      await api(`/api/admin/sets/${set.id}/delete`, {});
      await reload();
    } catch (err) {
      handle(err);
    }
  }

  return (
    <>
      <div className="slide-bar">
        <p><b>{t(`ทั้งหมด ${sets?.length ?? 0} เซต`, `${sets?.length ?? 0} sets`)}</b></p>
        <button disabled={!products} onClick={() => setEditing({})}>+ {t('เพิ่มเซต', 'Add set')}</button>
      </div>
      <div className="slide-cards">
        {sets?.map((set) => {
          const parts = BUILD_SLOTS.map((slot) => products?.find((p) => p.id === Number(set.parts[slot]))).filter(Boolean);
          const soldOut = parts.filter((p) => !p.stock).length;
          return (
          <article key={set.id} className={set.active ? 'slide-card' : 'slide-card off'}>
            <div className="slide-info">
              <b>{set.name}</b>
              <span className={`tag ${set.active ? 'paid' : ''}`}>{set.active ? t('แสดงอยู่', 'Visible') : t('ซ่อนอยู่', 'Hidden')}</span>
              <small className="muted">{t(`${Object.keys(set.parts).length} ชิ้น`, `${Object.keys(set.parts).length} parts`)}</small>
            </div>
            {parts.length > 0 && (
              <div className="card-body">
                <b className="price">{baht(parts.reduce((sum, p) => sum + price(p), 0))}</b>
                {soldOut > 0 && <span className="tag cancelled">{t(`ของหมด ${soldOut} ชิ้น`, `${soldOut} sold out`)}</span>}
                <ul>{parts.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
              </div>
            )}
            <div className="slide-actions">
              <button disabled={!products} onClick={() => setEditing(set)}>{t('แก้ไข', 'Edit')}</button>
              <button className="danger" onClick={() => remove(set)}>{t('ลบ', 'Delete')}</button>
            </div>
          </article>
          );
        })}
      </div>
      {sets && !sets.length && <p className="muted empty">{t('ยังไม่มีเซต กด "เพิ่มเซต" เพื่อเริ่ม', 'No sets yet')}</p>}
      {editing && products && (
        <SetEditor key={editing.id ?? 'new'} set={editing} products={products} handle={handle} close={() => setEditing(null)}
          saved={async () => { await reload(); toast(t('บันทึกเซตแล้ว', 'Set saved')); }} />
      )}
    </>
  );
}
