// ช่องใส่รูปหนึ่งรูป ย่อขนาดในเบราว์เซอร์ก่อนส่ง value = data URL ของรูปใหม่
import { useState } from 'react';
import { useLang } from '../i18n.jsx';
import { resizedBase64 } from '../lib/resizeImage.js';
import DropZone from './DropZone.jsx';

export default function ImageField({ value, stored, onChange }) {
  const { t } = useLang();
  const [error, setError] = useState('');
  const shown = value || stored;

  async function choose([file]) {
    setError('');
    try {
      onChange(`data:image/jpeg;base64,${await resizedBase64(file)}`);
    } catch {
      setError(t('เปิดไฟล์รูปนี้ไม่ได้', 'This file could not be read as an image'));
    }
  }

  return (
    <>
      {shown && <img className="field-preview" src={shown} alt="" />}
      <DropZone onFiles={choose}>
        <b>🖼 {shown ? t('เปลี่ยนรูป: ลากมาวางหรือกดเลือก', 'Change image: drop or click') : t('ใส่รูป: ลากมาวางหรือกดเลือก (ไม่บังคับ)', 'Add an image: drop or click (optional)')}</b>
      </DropZone>
      {error && <p className="error">{error}</p>}
    </>
  );
}
