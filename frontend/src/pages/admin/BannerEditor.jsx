// หน้าต่างเพิ่ม/แก้สไลด์ พร้อมตัวอย่างสดแบบที่ลูกค้าจะเห็น
import { useEffect, useRef, useState } from 'react';
import DropZone from '../../components/DropZone.jsx';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { resizedBase64 } from '../../lib/resizeImage.js';
import { CATEGORIES } from '../../../../shared/catalog.js';

// [ชื่อปุ่ม, หัวข้อ, ข้อความ, หัวข้ออังกฤษ, ข้อความอังกฤษ, ลิงก์]
const PRESETS = [
  [['ลดราคา', 'Sale'], 'ลดราคาประจำสัปดาห์', 'สินค้าไอทีราคาพิเศษ จำนวนจำกัด', 'Weekly deals', 'Special prices while stocks last', '/products'],
  [['สินค้าใหม่', 'New'], 'สินค้าเข้าใหม่', 'อุปกรณ์รุ่นล่าสุดพร้อมส่ง', 'New arrivals', 'The latest parts, ready to ship', '/products'],
  [['การ์ดจอ', 'GPU'], 'การ์ดจอรุ่นใหม่', 'เล่นเกมลื่น ทำงานกราฟิกไว', 'New graphics cards', 'Smooth gaming and faster creative work', '/products?category=gpu'],
  [['จัดสเปค', 'Builder'], 'จัดสเปคคอมตามงบ', 'บอกงบและการใช้งาน ระบบเลือกชิ้นส่วนที่เข้ากันให้', 'Build a PC to your budget', 'Tell us the budget and we pick matching parts', '/build'],
];

export default function BannerEditor({ banner, handle, close, saved }) {
  const { t } = useLang();
  const dialog = useRef(null);
  const [form, setForm] = useState({
    title: banner.title ?? '', body: banner.body ?? '', title_en: banner.title_en ?? '', body_en: banner.body_en ?? '',
    link: banner.link ?? '/products', show_text: banner.show_text ?? true,
  });
  const [picture, setPicture] = useState(''); // รูปใหม่ (data URL)
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);

  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const links = [
    ['/products', t('สินค้าทั้งหมด', 'All products')],
    ['/build', t('จัดสเปคคอม', 'PC builder')],
    ...Object.entries(CATEGORIES).map(([k, v]) => [`/products?category=${k}`, t(`หมวด${v.th}`, `${v.en} category`)]),
  ];
  const custom = !links.some(([value]) => value === form.link);
  const stored = banner.has_image ? `/api/admin/banners/${banner.id}/image?v=${banner.image_rev}` : '';
  const image = picture || stored;

  async function choose([file]) {
    setMessage('');
    try {
      setPicture(`data:image/jpeg;base64,${await resizedBase64(file)}`);
    } catch {
      setMessage(t('เปิดไฟล์รูปนี้ไม่ได้', 'This file could not be read as an image'));
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const data = picture.split(',')[1];
      if (banner.id) {
        await api(`/api/admin/banners/${banner.id}`, form, 'PUT');
        if (data) await api(`/api/admin/banners/${banner.id}/image`, { image: data });
      } else {
        await api('/api/admin/banners', { ...form, image: data });
      }
      await saved();
      close();
    } catch (err) {
      if (err.status === 401) handle(err);
      else setMessage(err.message);
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="editor narrow" onClose={close}>
      <form onSubmit={submit}>
        <div className="editor-head">
          <div>
            <h3>{banner.id ? t('แก้ไขสไลด์', 'Edit slide') : t('เพิ่มสไลด์โปรโมชัน', 'New promotion slide')}</h3>
            <small className="muted">{t('ตัวอย่างด้านล่างเปลี่ยนตามที่พิมพ์ทันที', 'The preview updates as you type')}</small>
          </div>
          <button type="button" className="editor-x" aria-label={t('ปิด', 'Close')} onClick={close}>×</button>
        </div>
        <div className="editor-body single">
          <div className={`stage${image ? '' : ' plain'}`}>
            {image && <img src={image} alt="" />}
            {(!image || form.show_text) && (
              <span>
                <strong>{form.title || t('หัวข้อสไลด์', 'Slide title')}</strong>
                {form.body && <span>{form.body}</span>}
                <em>{t('ดูเลย', 'See more')} →</em>
              </span>
            )}
          </div>

          {!banner.id && (
            <div className="presets">
              <small className="muted">{t('เริ่มจากแบบสำเร็จรูป:', 'Start from a preset:')}</small>
              {PRESETS.map(([name, title, body, titleEn, bodyEn, link]) => (
                <button type="button" key={title} className="secondary"
                  onClick={() => setForm({ ...form, title, body, title_en: titleEn, body_en: bodyEn, link })}>{t(...name)}</button>
              ))}
            </div>
          )}

          <DropZone onFiles={choose}>
            <b>🖼 {image ? t('เปลี่ยนรูป: ลากมาวางหรือกดเลือก', 'Change image: drop or click') : t('ใส่รูปพื้นหลัง: ลากมาวางหรือกดเลือก', 'Add a background: drop or click')}</b>
            <small className="muted">{t('แนะนำ 1600 × 600 ไม่ใส่ก็ได้ ระบบจะใช้พื้นสี', '1600 × 600 recommended. Optional: a colour background is used without one.')}</small>
          </DropZone>
          {image && (
            <label className="check"><input type="checkbox" checked={form.show_text} onChange={(e) => setForm({ ...form, show_text: e.target.checked })} />
              {t('แสดงหัวข้อและข้อความทับบนรูป', 'Show the title and text over the image')}</label>
          )}

          <div className="grid2">
            <label><span>{t('หัวข้อ (ไทย)', 'Title (Thai)')}<i className="req">*</i></span><input required maxLength={100} {...bind('title')} /></label>
            <label>{t('หัวข้อ (อังกฤษ)', 'Title (English)')}<input maxLength={100} {...bind('title_en')} /></label>
            <label>{t('ข้อความ (ไทย)', 'Text (Thai)')}<textarea rows="2" maxLength={300} {...bind('body')} /></label>
            <label>{t('ข้อความ (อังกฤษ)', 'Text (English)')}<textarea rows="2" maxLength={300} {...bind('body_en')} /></label>
            <label>{t('กดแล้วไปที่', 'Opens')}
              <select value={custom ? 'custom' : form.link} onChange={(e) => setForm({ ...form, link: e.target.value === 'custom' ? '/' : e.target.value })}>
                {links.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                <option value="custom">{t('กำหนดเอง…', 'Custom…')}</option>
              </select>
            </label>
            {custom && <label>{t('ลิงก์ในเว็บ (ขึ้นต้นด้วย /)', 'Path (starts with /)')}<input maxLength={200} {...bind('link')} /></label>}
          </div>
        </div>
        <div className="editor-foot">
          <span className="note error" role="status">{message}</span>
          <button type="button" className="secondary" onClick={close}>{t('ยกเลิก', 'Cancel')}</button>
          <button disabled={busy}>{banner.id ? t('บันทึก', 'Save') : t('เพิ่มสไลด์', 'Add slide')}</button>
        </div>
      </form>
    </dialog>
  );
}
