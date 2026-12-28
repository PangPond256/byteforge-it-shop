// หน้าต่างฟอร์มหลังบ้าน: หัว เนื้อหา ปุ่มบันทึก และข้อความผิดพลาด
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n.jsx';

export default function FormDialog({ title, close, save, handle, children }) {
  const { t } = useLang();
  const dialog = useRef(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await save();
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
          <h3>{title}</h3>
          <button type="button" className="editor-x" aria-label={t('ปิด', 'Close')} onClick={close}>×</button>
        </div>
        <div className="editor-body single">{children}</div>
        <div className="editor-foot">
          <span className="note error" role="status">{message}</span>
          <button type="button" className="secondary" onClick={close}>{t('ยกเลิก', 'Cancel')}</button>
          <button disabled={busy}>{t('บันทึก', 'Save')}</button>
        </div>
      </form>
    </dialog>
  );
}
