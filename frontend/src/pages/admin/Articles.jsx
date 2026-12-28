// เขียนและแก้บทความ
import { useState } from 'react';
import FormDialog from '../../components/FormDialog.jsx';
import ImageField from '../../components/ImageField.jsx';
import { ask } from '../../components/dialog.js';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';

function ArticleEditor({ article, handle, close, saved }) {
  const { t } = useLang();
  const [form, setForm] = useState({
    title: article.title ?? '', title_en: article.title_en ?? '', body: article.body ?? '', body_en: article.body_en ?? '',
    active: article.active ?? true,
  });
  const [picture, setPicture] = useState('');
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <FormDialog title={article.id ? t('แก้บทความ', 'Edit article') : t('เขียนบทความ', 'New article')} close={close} handle={handle}
      save={async () => {
        await api(article.id ? `/api/admin/articles/${article.id}` : '/api/admin/articles', { ...form, image: picture.split(',')[1] });
        await saved();
      }}>
      <label><span>{t('หัวข้อ (ไทย)', 'Title (Thai)')}<i className="req">*</i></span><input required maxLength={120} {...bind('title')} /></label>
      <label><span>{t('เนื้อหา (ไทย)', 'Content (Thai)')}<i className="req">*</i></span><textarea required rows="10" maxLength={10000} {...bind('body')} /></label>
      <small className="muted">{t('เว้นหนึ่งบรรทัดเพื่อขึ้นย่อหน้าใหม่ ขึ้นต้นบรรทัดด้วย ## เพื่อทำหัวข้อย่อย', 'Leave a blank line between paragraphs; start a line with ## for a subheading')}</small>
      <label>{t('หัวข้อ (อังกฤษ)', 'Title (English)')}<input maxLength={120} {...bind('title_en')} /></label>
      <label>{t('เนื้อหา (อังกฤษ)', 'Content (English)')}<textarea rows="6" maxLength={10000} {...bind('body_en')} /></label>
      <ImageField value={picture} onChange={setPicture} stored={article.has_image ? `/api/admin/articles/${article.id}/image?v=${article.image_rev}` : ''} />
      <label className="check"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
        {t('เผยแพร่ในหน้าร้าน', 'Publish in the shop')}</label>
    </FormDialog>
  );
}

export default function Articles({ handle, toast }) {
  const { t } = useLang();
  const [articles, reload] = useData('/api/admin/articles', handle);
  const [editing, setEditing] = useState(null); // {} = เขียนใหม่

  async function remove(a) {
    if (!(await ask({ title: t(`ลบบทความ "${a.title}" ถาวร?`, `Permanently delete "${a.title}"?`), ok: t('ลบ', 'Delete'), danger: true }))) return;
    try {
      await api(`/api/admin/articles/${a.id}/delete`, {});
      await reload();
    } catch (err) {
      handle(err);
    }
  }

  return (
    <>
      <div className="slide-bar">
        <p><b>{t(`ทั้งหมด ${articles?.length ?? 0} บทความ`, `${articles?.length ?? 0} articles`)}</b></p>
        <button onClick={() => setEditing({})}>+ {t('เขียนบทความ', 'New article')}</button>
      </div>
      <div className="slide-cards">
        {articles?.map((a) => (
          <article key={a.id} className={a.active ? 'slide-card' : 'slide-card off'}>
            <div className="slide-info">
              <b>{a.title}</b>
              <span className={`tag ${a.active ? 'paid' : ''}`}>{a.active ? t('เผยแพร่', 'Published') : t('ฉบับร่าง', 'Draft')}</span>
            </div>
            <div className="card-body">
              <p>{a.body.replace(/^##\s*/gm, '').slice(0, 120)}{a.body.length > 120 ? '…' : ''}</p>
            </div>
            <div className="slide-actions">
              <button onClick={() => setEditing(a)}>{t('แก้ไข', 'Edit')}</button>
              <button className="danger" onClick={() => remove(a)}>{t('ลบ', 'Delete')}</button>
            </div>
          </article>
        ))}
      </div>
      {articles && !articles.length && <p className="muted empty">{t('ยังไม่มีบทความ', 'No articles yet')}</p>}
      {editing && (
        <ArticleEditor key={editing.id ?? 'new'} article={editing} handle={handle} close={() => setEditing(null)}
          saved={async () => { await reload(); toast(t('บันทึกบทความแล้ว', 'Article saved')); }} />
      )}
    </>
  );
}
