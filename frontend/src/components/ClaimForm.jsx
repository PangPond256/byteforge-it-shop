// ฟอร์มแจ้งเคลม: อาการเสีย และรูปถ่ายไม่เกิน 3 รูป
import { useState } from 'react';
import { useLang } from '../i18n.jsx';
import { resizedBase64 } from '../lib/resizeImage.js';

const MAX_PHOTOS = 3;

export default function ClaimForm({ item, send, close }) {
  const { t } = useLang();
  const [detail, setDetail] = useState('');
  const [photos, setPhotos] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function pick(e) {
    const files = [...e.target.files];
    e.target.value = '';
    setMessage('');
    if (photos.length + files.length > MAX_PHOTOS) setMessage(t('แนบได้ไม่เกิน 3 รูป', 'At most 3 photos'));
    try {
      const added = await Promise.all(files.slice(0, MAX_PHOTOS - photos.length).map(resizedBase64));
      setPhotos((current) => [...current, ...added].slice(0, MAX_PHOTOS));
    } catch {
      setMessage(t('เปิดไฟล์รูปนี้ไม่ได้ ใช้ JPG, PNG หรือ WEBP', 'Cannot read that file; use JPG, PNG or WEBP'));
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    if (await send('claim', { item: item.id, detail, photos })) close();
    else setBusy(false);
  }

  return (
    <form className="form claim-form" onSubmit={submit}>
      <label>{t('อาการเสียเป็นอย่างไร', 'What is wrong with it?')}
        <textarea required maxLength="500" rows="3" value={detail} onChange={(e) => setDetail(e.target.value)} />
      </label>
      <label>{t('รูปถ่ายอาการเสีย (ไม่บังคับ ไม่เกิน 3 รูป)', 'Photos of the fault (optional, up to 3)')}
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={photos.length >= MAX_PHOTOS} onChange={pick} />
      </label>
      {photos.length > 0 && (
        <div className="gallery">
          {photos.map((photo, i) => (
            <figure key={i}>
              <img src={`data:image/jpeg;base64,${photo}`} alt={t(`รูปที่ ${i + 1}`, `Photo ${i + 1}`)} />
              <button type="button" className="secondary" onClick={() => setPhotos(photos.filter((_, n) => n !== i))}>{t('ลบ', 'Remove')}</button>
            </figure>
          ))}
        </div>
      )}
      {message && <small className="error">{message}</small>}
      <div className="toolbar">
        <button disabled={busy}>{t('ส่งเรื่องเคลม', 'Send claim')}</button>
        <button type="button" className="secondary" onClick={close}>{t('ยกเลิก', 'Cancel')}</button>
      </div>
    </form>
  );
}
