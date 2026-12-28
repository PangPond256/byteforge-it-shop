// ฟอร์มเพิ่ม/แก้สินค้า: ข้อมูลอยู่ซ้าย รูปกับตัวอย่างการ์ดอยู่ขวา ใส่รูปได้ก่อนบันทึก
import { useEffect, useRef, useState } from 'react';
import DropZone from '../../components/DropZone.jsx';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';
import { BUILD_FIELDS, SPEC_TEMPLATES, nextSku } from '../../lib/productTemplates.js';
import { resizedBase64 } from '../../lib/resizeImage.js';
import { CATEGORIES } from '../../../../shared/catalog.js';

const MAX_IMAGES = 6;
const TEXT = ['sku', 'name', 'brand', 'price', 'sale_price', 'warranty_months', 'stock', 'socket', 'ram_type', 'watts', 'description', 'description_en'];

const initial = (p) => ({
  ...Object.fromEntries(TEXT.map((k) => [k, String(p[k] ?? '')])),
  category: p.category ?? 'cpu',
  igpu: p.igpu ?? false,
  active: p.active ?? true,
  specs: p.specs ?? [],
  specs_en: p.specs_en ?? [],
});

export default function ProductEditor({ product, products, handle, close, saved, reload }) {
  const { t } = useLang();
  const dialog = useRef(null);
  const body = useRef(null);
  const [form, setForm] = useState(() => initial(product));
  const [queue, setQueue] = useState([]); // รูปที่รอส่ง (data URL) ของสินค้าใหม่
  const [lang, setLang] = useState('th');
  const [message, setMessage] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirming, setConfirming] = useState(null); // 'delete' | 'close'
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);

  const set = (key, value) => { setForm((f) => ({ ...f, [key]: value })); setDirty(true); setOk(''); };
  const bind = (key) => ({ value: form[key], onChange: (e) => set(key, e.target.value) });
  const images = product.images ?? [];
  const room = MAX_IMAGES - images.length - queue.length;
  const fields = BUILD_FIELDS[form.category] ?? [];
  const specKey = lang === 'th' ? 'specs' : 'specs_en';
  const rows = form[specKey];
  const setRows = (next) => set(specKey, next);
  const brands = [...new Set((products ?? []).map((p) => p.brand).filter(Boolean))].sort();

  async function run(fn) {
    setMessage('');
    setOk('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      // กล่องแก้ไขบัง toast จึงแสดงข้อความในกล่อง
      if (err.status === 401) handle(err);
      else setMessage(err.message);
    }
    setBusy(false);
  }

  const send = (id, dataUrl) => api(`/api/admin/products/${id}/images`, { data: dataUrl.split(',')[1] });

  function addFiles(files) {
    const pictures = files.filter((f) => f.type.startsWith('image/'));
    if (!pictures.length) return;
    run(async () => {
      if (pictures.length > room) throw new Error(t(`ใส่ได้ไม่เกิน ${MAX_IMAGES} รูปต่อสินค้า`, `At most ${MAX_IMAGES} photos per product`));
      const ready = [];
      for (const file of pictures) {
        try {
          ready.push(`data:image/jpeg;base64,${await resizedBase64(file)}`);
        } catch {
          throw new Error(t(`เปิดไฟล์ ${file.name} เป็นรูปไม่ได้`, `${file.name} could not be read as an image`));
        }
      }
      if (!product.id) {
        setQueue((q) => [...q, ...ready]);
        setDirty(true);
        return;
      }
      for (const url of ready) await send(product.id, url);
      await reload();
    });
  }

  // วางรูปจากคลิปบอร์ดได้ (คัดลอกรูปจากเว็บผู้ผลิตแล้วกด Ctrl+V)
  const paste = useRef(addFiles);
  paste.current = addFiles;
  useEffect(() => {
    const listener = (e) => {
      const files = [...e.clipboardData.files];
      if (!files.length) return;
      e.preventDefault();
      paste.current(files);
    };
    window.addEventListener('paste', listener);
    return () => window.removeEventListener('paste', listener);
  }, []);

  function submit(e) {
    e.preventDefault();
    const again = e.nativeEvent.submitter?.value === 'again';
    const clean = (list) => list.filter(([k, v]) => k.trim() && v.trim());
    const data = {
      ...form,
      socket: fields.includes('socket') ? form.socket : '',
      ram_type: fields.includes('ram_type') ? form.ram_type : '',
      watts: fields.includes('watts') ? form.watts : '',
      igpu: fields.includes('igpu') && form.igpu,
      specs: clean(form.specs),
      specs_en: clean(form.specs_en),
    };
    run(async () => {
      if (product.id) {
        await api(`/api/admin/products/${product.id}`, data, 'PUT');
        await reload();
        setDirty(false);
        setOk(t('บันทึกแล้ว', 'Saved'));
        return;
      }
      const { id } = await api('/api/admin/products', data);
      let failed = '';
      for (const url of queue) {
        try { await send(id, url); } catch (err) { failed = err.message; }
      }
      await saved(failed || again ? null : id);
      if (failed) handle(new Error(t(`บันทึกสินค้าแล้ว แต่ส่งรูปไม่ครบ: ${failed}`, `Product saved, but a photo failed: ${failed}`)));
      if (again && !failed) {
        setForm({ ...initial({}), category: form.category, brand: form.brand, warranty_months: form.warranty_months });
        setQueue([]);
        setDirty(false);
        setOk(t(`เพิ่ม "${data.name}" แล้ว กรอกรายการต่อไปได้เลย`, `Added "${data.name}". Enter the next one.`));
        body.current.scrollTop = 0;
      }
    });
  }

  const removeImage = (id) => run(async () => {
    await api(`/api/admin/images/${id}/delete`, {});
    await reload();
  });

  const remove = () => run(async () => {
    setConfirming(null);
    await api(`/api/admin/products/${product.id}/delete`, {});
    await reload();
    close();
  });

  // ยืนยันในกล่องเดิม ไม่ใช้กล่อง confirm ของเบราว์เซอร์
  const askClose = () => {
    if (confirming) setConfirming(null);
    else if (dirty) setConfirming('close');
    else close();
  };

  function useTemplate() {
    const have = new Set(rows.map(([k]) => k));
    setRows([...rows, ...(SPEC_TEMPLATES[form.category] ?? []).map(([th, en]) => [lang === 'th' ? th : en, '']).filter(([k]) => !have.has(k))]);
  }

  const jump = (id) => body.current.querySelector(`#${id}`).scrollIntoView({ behavior: 'smooth' });
  const price = Number(form.price) || 0;
  const sale = form.sale_price === '' ? null : Number(form.sale_price);
  const badSale = sale !== null && sale >= price;
  const photo = images.length ? `/api/images/${images[0]}` : queue[0];
  const checks = [
    [form.name && form.sku, t('ชื่อและ SKU', 'Name and SKU')],
    [price > 0, t('ราคา', 'Price')],
    [images.length + queue.length, t('รูปอย่างน้อย 1 รูป', 'At least 1 photo')],
    [form.description, t('คำอธิบายสินค้า', 'Description')],
    [form.specs.some(([, v]) => v.trim()), t('สเปค', 'Specs')],
  ];
  const done = checks.filter(([v]) => v).length;

  const input = (label, key, props, hint) => (
    <label className={props?.wide ? 'wide' : undefined}><span>{label}{props?.required && <i className="req">*</i>}</span>
      <input {...bind(key)} {...props} wide={undefined} />
      {hint && <small className="muted">{hint}</small>}
    </label>
  );

  return (
    <dialog ref={dialog} className="editor" onCancel={(e) => { e.preventDefault(); askClose(); }}>
      <form onSubmit={submit}>
        <div className="editor-head">
          <div>
            <h3>{product.id ? t('แก้ไขสินค้า', 'Edit product') : t('เพิ่มสินค้าใหม่', 'New product')}</h3>
            <small className="muted">{product.id ? product.name : t('ช่องที่มี * ต้องกรอก ที่เหลือเติมทีหลังได้', 'Fields marked * are required; the rest can wait')}</small>
          </div>
          <div className="editor-jump">
            {[['s-main', t('ข้อมูลหลัก', 'Basics')], ['s-price', t('ราคา', 'Price')], ['s-detail', t('รายละเอียด', 'Details')], ['s-build', t('จัดสเปค', 'Builder')]].map(([id, label]) => (
              <button type="button" key={id} className="secondary" onClick={() => jump(id)}>{label}</button>
            ))}
          </div>
          <button type="button" className="editor-x" aria-label={t('ปิด', 'Close')} onClick={askClose}>×</button>
        </div>

        <div className="editor-body" ref={body}>
          <div className="editor-main">
            <section id="s-main">
              <h4>{t('ข้อมูลหลัก', 'Basics')}</h4>
              <div className="chips" role="group" aria-label={t('หมวดหมู่', 'Category')}>
                {Object.entries(CATEGORIES).map(([k, v]) => (
                  <button type="button" key={k} className={k === form.category ? 'on' : ''} aria-pressed={k === form.category}
                    onClick={() => set('category', k)}>{t(v)}</button>
                ))}
              </div>
              <div className="grid2">
                {input(t('ชื่อสินค้า', 'Product name'), 'name', { required: true, maxLength: 200, wide: true, placeholder: t('เช่น AMD Ryzen 7 9800X3D', 'e.g. AMD Ryzen 7 9800X3D') })}
                {input(t('แบรนด์', 'Brand'), 'brand', { maxLength: 60, list: 'brands' })}
                <label><span>SKU<i className="req">*</i></span>
                  <span className="with-button">
                    <input {...bind('sku')} required maxLength={40} />
                    <button type="button" className="secondary" onClick={() => set('sku', nextSku(form.category, products))}>{t('สร้างให้', 'Generate')}</button>
                  </span>
                </label>
                <datalist id="brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
              </div>
            </section>

            <section id="s-price">
              <h4>{t('ราคา สต็อก และประกัน', 'Price, stock and warranty')}</h4>
              <div className="grid2">
                {input(t('ราคาปกติ (บาท)', 'Price (baht)'), 'price', { type: 'number', min: 0, required: true })}
                {input(t('ราคาโปรโมชัน (บาท)', 'Sale price (baht)'), 'sale_price', { type: 'number', min: 0 },
                  sale === null ? t('เว้นว่าง = ไม่ลดราคา', 'Empty = no sale') : badSale ? t('ต้องต่ำกว่าราคาปกติ', 'Must be below the normal price') : t(`ลด ${Math.round((1 - sale / price) * 100)}%`, `${Math.round((1 - sale / price) * 100)}% off`))}
                {!product.id && input(t('สต็อกเริ่มต้น (ชิ้น)', 'Opening stock'), 'stock', { type: 'number', min: 0, placeholder: '0' })}
                <label>{t('ประกัน', 'Warranty')}
                  <select {...bind('warranty_months')}>
                    {[...new Set(['', '12', '24', '36', '60', '120', form.warranty_months])].map((m) => (
                      <option key={m} value={m}>{!Number(m) ? t('ไม่ระบุ', 'Not stated') : t(`${m} เดือน`, `${m} months`)}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="switch">
                <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
                <span><b>{t('เปิดขายหน้าร้าน', 'Show in the shop')}</b><small className="muted">{t('ปิดไว้ = เก็บเป็นร่าง ลูกค้าไม่เห็น', 'Off = draft, hidden from customers')}</small></span>
              </label>
            </section>

            <section id="s-detail">
              <h4>{t('รายละเอียดที่ลูกค้าเห็น', 'What customers read')}</h4>
              <div className="tabs">
                {[['th', 'ภาษาไทย'], ['en', 'English']].map(([k, label]) => (
                  <button type="button" key={k} className={lang === k ? 'on' : ''} aria-pressed={lang === k} onClick={() => setLang(k)}>{label}</button>
                ))}
              </div>
              <label>{lang === 'th' ? t('คำอธิบายสินค้า', 'Description (Thai)') : t('คำอธิบาย (อังกฤษ)', 'Description (English)')}
                <textarea rows="3" maxLength="3000" {...bind(lang === 'th' ? 'description' : 'description_en')}
                  placeholder={lang === 'th' ? 'จุดเด่น เหมาะกับใคร ใช้ทำอะไรได้ดี' : 'Highlights and who it suits'} />
              </label>
              <div className="spec-head">
                <b>{t('สเปค', 'Specs')}</b>
                {SPEC_TEMPLATES[form.category] && <button type="button" className="secondary" onClick={useTemplate}>✨ {t(`เติมหัวข้อแนะนำของ${CATEGORIES[form.category].th}`, `Add suggested ${CATEGORIES[form.category].en} rows`)}</button>}
              </div>
              {rows.map(([k, v], i) => {
                const hint = SPEC_TEMPLATES[form.category]?.find(([th, en]) => k === th || k === en)?.[2];
                const change = (col, value) => setRows(rows.map((row, n) => (n === i ? (col ? [row[0], value] : [value, row[1]]) : row)));
                return (
                  <div className="spec-row" key={i}>
                    <input aria-label={t('หัวข้อ', 'Name')} placeholder={t('หัวข้อ', 'Name')} maxLength={60} value={k} onChange={(e) => change(0, e.target.value)} />
                    <input aria-label={t('ค่า', 'Value')} placeholder={hint ? t(`เช่น ${hint}`, `e.g. ${hint}`) : t('ค่า', 'Value')} maxLength={200} value={v === '-' ? '' : v} onChange={(e) => change(1, e.target.value)} />
                    <button type="button" className="secondary" aria-label={t('ลบแถว', 'Remove row')} onClick={() => setRows(rows.filter((_, n) => n !== i))}>×</button>
                  </div>
                );
              })}
              <button type="button" className="secondary add-row" onClick={() => setRows([...rows, ['', '']])}>+ {t('เพิ่มแถว', 'Add row')}</button>
              <small className="muted">{t('แถวที่ไม่ได้กรอกค่าจะไม่ถูกบันทึก ถ้าไม่กรอกภาษาอังกฤษ หน้าร้านจะใช้ภาษาไทย', 'Rows without a value are not saved. Thai is shown when English is empty.')}</small>
            </section>

            <section id="s-build">
              <h4>{t('สำหรับระบบจัดสเปคคอม', 'For the PC builder')}</h4>
              {fields.length ? (
                <div className="grid2">
                  {fields.includes('socket') && input('Socket', 'socket', { maxLength: 20, list: 'sockets' }, t('ซีพียูกับเมนบอร์ดต้องตรงกัน', 'CPU and motherboard must match'))}
                  {fields.includes('ram_type') && input(t('ชนิดแรม', 'RAM type'), 'ram_type', { maxLength: 20, list: 'ramtypes' })}
                  {fields.includes('watts') && input(form.category === 'psu' ? t('จ่ายไฟได้ (W)', 'Output (W)') : t('ใช้ไฟประมาณ (W)', 'Power draw (W)'), 'watts', { type: 'number', min: 0 })}
                  {fields.includes('igpu') && (
                    <label className="check"><input type="checkbox" checked={form.igpu} onChange={(e) => set('igpu', e.target.checked)} />{t('มีการ์ดจอในตัว', 'Has built-in graphics')}</label>
                  )}
                  <datalist id="sockets">{['AM5', 'AM4', 'LGA1851', 'LGA1700'].map((s) => <option key={s} value={s} />)}</datalist>
                  <datalist id="ramtypes">{['DDR5', 'DDR4'].map((s) => <option key={s} value={s} />)}</datalist>
                </div>
              ) : <p className="muted">{t('หมวดนี้ไม่ต้องกรอกอะไรเพิ่ม', 'Nothing needed for this category')}</p>}
            </section>
          </div>

          <aside className="editor-side">
            <section>
              <h4>{t('รูปสินค้า', 'Photos')} <small className="muted">{images.length + queue.length}/{MAX_IMAGES}</small></h4>
              <DropZone multiple onFiles={addFiles}>
                <b>📷 {t('ลากรูปมาวาง หรือกดเลือก', 'Drop photos or click')}</b>
                <small className="muted">{t('หรือคัดลอกรูปแล้วกด Ctrl+V · ระบบย่อขนาดให้เอง', 'Or paste with Ctrl+V · resized automatically')}</small>
              </DropZone>
              <div className="shots">
                {images.map((id, n) => (
                  <figure key={id}>
                    <img src={`/api/images/${id}`} alt="" />
                    {n === 0 && <span className="cover">{t('รูปหลัก', 'Cover')}</span>}
                    <button type="button" aria-label={t('ลบรูป', 'Remove photo')} onClick={() => removeImage(id)}>×</button>
                  </figure>
                ))}
                {queue.map((url, n) => (
                  <figure key={n}>
                    <img src={url} alt="" />
                    {!images.length && n === 0 && <span className="cover">{t('รูปหลัก', 'Cover')}</span>}
                    <button type="button" aria-label={t('ลบรูป', 'Remove photo')} onClick={() => setQueue(queue.filter((_, i) => i !== n))}>×</button>
                  </figure>
                ))}
              </div>
            </section>
            <section className="preview">
              <h4>{t('ลูกค้าจะเห็นแบบนี้', 'Customer view')}</h4>
              <div className="preview-card">
                {photo ? <img src={photo} alt="" /> : <div className="no-photo">{t(CATEGORIES[form.category])}</div>}
                <small className="muted">{form.brand || t('แบรนด์', 'Brand')}</small>
                <b>{form.name || t('ชื่อสินค้า', 'Product name')}</b>
                <span className="price">{baht(sale !== null && !badSale ? sale : price)}</span>
                {sale !== null && !badSale && <s className="muted">{baht(price)}</s>}
              </div>
            </section>
            <section>
              <h4>{t('ความครบถ้วน', 'Completeness')} <small className="muted">{done}/{checks.length}</small></h4>
              <progress max={checks.length} value={done} />
              <ul className="checks">
                {checks.map(([v, label]) => <li key={label} className={v ? 'yes' : ''}>{v ? '✓' : '○'} {label}</li>)}
              </ul>
            </section>
          </aside>
        </div>

        {confirming ? (
          <div className="editor-foot confirm" role="alertdialog" aria-labelledby="confirm-text">
            <span className="note" id="confirm-text">
              {confirming === 'delete'
                ? t(`ลบ "${product.name}" ถาวร? รูปและประวัติสต็อกจะถูกลบด้วย กู้คืนไม่ได้`, `Permanently delete "${product.name}" with its photos and stock history? This cannot be undone.`)
                : t('ปิดโดยไม่บันทึกที่แก้ไว้?', 'Close without saving your changes?')}
            </span>
            <button type="button" className="secondary" autoFocus onClick={() => setConfirming(null)}>{t('กลับไปแก้ต่อ', 'Keep editing')}</button>
            <button type="button" className="danger" onClick={confirming === 'delete' ? remove : close}>
              {confirming === 'delete' ? t('ยืนยันลบถาวร', 'Delete permanently') : t('ปิดโดยไม่บันทึก', 'Discard changes')}
            </button>
          </div>
        ) : (
          <div className="editor-foot">
            {product.id && <button type="button" className="danger" disabled={busy} onClick={() => setConfirming('delete')}>{t('ลบสินค้านี้', 'Delete product')}</button>}
            <span className="note" role="status">{message ? <span className="error">{message}</span> : ok}</span>
            <button type="button" className="secondary" onClick={askClose}>{t('ปิด', 'Close')}</button>
            {!product.id && <button className="secondary" value="again" disabled={busy}>{t('บันทึกแล้วเพิ่มต่อ', 'Save and add another')}</button>}
            <button disabled={busy}>{busy ? t('กำลังบันทึก…', 'Saving…') : t('บันทึกสินค้า', 'Save product')}</button>
          </div>
        )}
      </form>
    </dialog>
  );
}
