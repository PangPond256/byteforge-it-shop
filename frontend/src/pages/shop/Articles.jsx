// บทความแนะนำการเลือกซื้อ: รายการและหน้าอ่าน
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';

function useContent(url) {
  const [state, setState] = useState({});
  useEffect(() => {
    setState({});
    api(url).then((data) => setState({ data })).catch((e) => setState({ error: e.message }));
  }, [url]);
  return state;
}

const picture = (a) => `/api/article-images/${a.id}?v=${a.image_rev}`;

function useDate() {
  const { lang } = useLang();
  return (value) => new Date(value).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'long' });
}

export default function Articles() {
  const { lang, t } = useLang();
  const date = useDate();
  const { data, error } = useContent('/api/articles');
  const pick = (a, key) => (lang === 'en' && a[`${key}_en`]) || a[key];

  return (
    <>
      <h1>{t('บทความ', 'Articles')}</h1>
      {error && <p className="error">{error}</p>}
      {data && !data.length && <p className="muted">{t('ยังไม่มีบทความ', 'No articles yet')}</p>}
      <div className="articles">
        {data?.map((a) => (
          <Link key={a.id} to={`/articles/${a.id}`}>
            {a.has_image ? <img src={picture(a)} alt="" /> : <span className="no-cover">📰</span>}
            <b>{pick(a, 'title')}</b>
            <small>{pick(a, 'excerpt')}…</small>
            <em>{date(a.created_at)}</em>
          </Link>
        ))}
      </div>
    </>
  );
}

export function Article() {
  const { id } = useParams();
  const { lang, t } = useLang();
  const date = useDate();
  const { data: a, error } = useContent(`/api/articles/${id}`);
  const back = <p><Link to="/articles">← {t('บทความทั้งหมด', 'All articles')}</Link></p>;
  if (!a) return <>{back}<p className={error ? 'error' : 'muted'}>{error || t('กำลังโหลด…', 'Loading…')}</p></>;

  // ย่อหน้าคั่นด้วยบรรทัดว่าง บรรทัดที่ขึ้นต้น ## เป็นหัวข้อย่อย
  const blocks = ((lang === 'en' && a.body_en) || a.body).split(/\n\s*\n|\n(?=## )|(?<=^## .*)\n/m).filter((s) => s.trim());

  return (
    <article className="article">
      {back}
      <h1>{(lang === 'en' && a.title_en) || a.title}</h1>
      <p className="muted">{date(a.created_at)}</p>
      {a.has_image && <img src={picture(a)} alt="" />}
      {blocks.map((block, i) => (block.startsWith('## ')
        ? <h2 key={i}>{block.slice(3)}</h2>
        : <p key={i}>{block}</p>))}
    </article>
  );
}
