// แก้ป้ายโปรเล็กหนึ่งช่อง
import { useState } from 'react';
import FormDialog from '../../components/FormDialog.jsx';
import ImageField from '../../components/ImageField.jsx';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';

export default function TileEditor({ tile, handle, close, saved }) {
  const { t } = useLang();
  const [products] = useData('/api/admin/products', handle);
  const [form, setForm] = useState({
    title: tile.title ?? '', title_en: tile.title_en ?? '', label: tile.label ?? '', label_en: tile.label_en ?? '',
    link: tile.link ?? '/products',
  });
  const [picture, setPicture] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const pages = [
    ['/products', t('สินค้าทั้งหมด', 'All products')],
    ['/products?sale=1', t('สินค้าลดราคา', 'On sale')],
    ['/build', t('จัดสเปคคอม', 'PC builder')],
    ['/sets', t('เซตคอมจากร้าน', 'PC sets')],
    ['/articles', t('บทความ', 'Articles')],
  ];

  async function save() {
    await api(`/api/admin/tiles/${tile.slot}`, { ...form, image: picture.split(',')[1], removeImage });
    await saved();
  }

  // เลือกสินค้าแล้วเติมข้อความให้ถ้ายังว่าง
  function pickLink(link) {
    const product = products?.find((p) => link === `/product/${p.id}`);
    setForm({ ...form, link, title: form.title || product?.name.slice(0, 80) || '' });
  }

  return (
    <FormDialog title={t('แก้ป้ายโปรเล็ก', 'Edit promo tile')} close={close} save={save} handle={handle}>
      <label>{t('กดแล้วไปที่', 'Opens')}
        <select value={form.link} onChange={(e) => pickLink(e.target.value)}>
          <optgroup label={t('หน้าในร้าน', 'Pages')}>
            {pages.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </optgroup>
          <optgroup label={t('สินค้า (ใช้รูปและราคาของสินค้าให้)', 'Products (uses their photo and price)')}>
            {products?.map((p) => <option key={p.id} value={`/product/${p.id}`}>{p.name}</option>)}
          </optgroup>
        </select>
      </label>
      <div className="grid2">
        <label><span>{t('ข้อความหลัก (ไทย)', 'Headline (Thai)')}<i className="req">*</i></span><input required maxLength={80} {...bind('title')} /></label>
        <label>{t('ข้อความหลัก (อังกฤษ)', 'Headline (English)')}<input maxLength={80} {...bind('title_en')} /></label>
        <label>{t('ป้ายเล็ก (ไทย)', 'Small label (Thai)')}<input maxLength={40} {...bind('label')} /></label>
        <label>{t('ป้ายเล็ก (อังกฤษ)', 'Small label (English)')}<input maxLength={40} {...bind('label_en')} /></label>
      </div>
      <ImageField value={picture} onChange={(data) => { setPicture(data); setRemoveImage(false); }}
        stored={tile.has_image && !removeImage ? `/api/tile-images/${tile.slot}?v=${tile.image_rev}` : ''} />
      {(tile.has_image || picture) && !removeImage && (
        <button type="button" className="secondary" onClick={() => { setPicture(''); setRemoveImage(true); }}>{t('เอารูปที่ใส่ออก', 'Remove my image')}</button>
      )}
    </FormDialog>
  );
}
