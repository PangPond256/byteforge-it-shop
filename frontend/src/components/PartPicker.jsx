// ช่องเลือกชิ้นส่วนทีละหมวดในหน้าจัดสเปค: ค้นหา กรองแบรนด์ เรียงราคา และเตือนรุ่นที่ใช้ร่วมกันไม่ได้
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { matchesQuery } from '../lib/search.js';
import { specRows } from '../lib/specs.js';
import { CATEGORIES } from '../../../shared/catalog.js';
import { PART_HELP, checkBuild } from '../../../shared/pcBuilder.js';
import { Price, Stock, Thumb } from './product.jsx';

export default function PartPicker({ category, products, picked, choose, next }) {
  const { lang, t } = useLang();
  const [q, setQ] = useState('');
  const [brand, setBrand] = useState('');
  const [sort, setSort] = useState('asc');
  const all = products.filter((p) => p.category === category);
  const brands = [...new Set(all.map((p) => p.brand))].sort();
  const current = picked[category];

  // คำเตือนที่เกิดเพิ่มเมื่อเอาชิ้นนี้ไปใส่กับชิ้นอื่นที่เลือกไว้
  const others = { ...picked, [category]: undefined };
  const before = checkBuild(others, lang);
  const list = all
    .filter((p) => (!brand || p.brand === brand) && matchesQuery(p, q))
    .map((p) => ({ p, issues: checkBuild({ ...others, [category]: p }, lang).filter((w) => !before.includes(w)) }))
    // ของหมดและรุ่นที่เข้ากันไม่ได้ไปอยู่ท้ายรายการ
    .sort((a, b) => !a.p.stock - !b.p.stock || !!a.issues.length - !!b.issues.length
      || (sort === 'asc' ? a.p.price - b.p.price : b.p.price - a.p.price));

  return (
    <section className="picker">
      <div className="panel">
        <h3>{t(CATEGORIES[category])}</h3>
        <small className="muted">{t(PART_HELP[category])}</small>
        <div className="toolbar">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)}
            aria-label={t('ค้นหาชิ้นส่วน', 'Search parts')} placeholder={t('ค้นหาชื่อหรือแบรนด์', 'Search name or brand')} />
          <select aria-label={t('เรียงลำดับ', 'Sort')} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="asc">{t('ราคาต่ำ → สูง', 'Price: low → high')}</option>
            <option value="desc">{t('ราคาสูง → ต่ำ', 'Price: high → low')}</option>
          </select>
        </div>
        {brands.length > 1 && (
          <div className="brand-chips">
            {['', ...brands].map((b) => (
              <button key={b} type="button" className={b === brand ? 'on' : ''} aria-pressed={b === brand} onClick={() => setBrand(b)}>
                {b || t('ทุกแบรนด์', 'All brands')}
              </button>
            ))}
          </div>
        )}
      </div>

      {current && (
        <div className="picked-bar">
          <Thumb product={current} />
          <span><small>{t('เลือกไว้แล้ว', 'Selected')}</small><b>{current.name}</b></span>
          {next && <button type="button" onClick={next.go}>{t('ถัดไป', 'Next')}: {t(CATEGORIES[next.category])} →</button>}
        </div>
      )}

      <div className="part-grid">
        {list.map(({ p, issues }) => {
          const on = current?.id === p.id;
          return (
            <article key={p.id} className={on ? 'card part on' : 'card part'}>
              <Thumb product={p} />
              <small className="muted">{p.brand}</small>
              <h4><Link to={`/product/${p.id}`}>{p.name}</Link></h4>
              <ul>{specRows(p, lang, t).slice(0, 3).map(([key, value], n) => <li key={n}>{key} {value}</li>)}</ul>
              {issues.map((w) => <small key={w} className="clash">⚠ {w}</small>)}
              <Stock stock={p.stock} />
              <Price product={p} />
              <button type="button" className={on ? 'secondary' : ''} disabled={!p.stock && !on} onClick={() => choose(on ? null : p.id)}>
                {on ? t('✓ เลือกแล้ว (กดเพื่อเอาออก)', '✓ Selected (tap to remove)') : t('เลือก', 'Choose')}
              </button>
            </article>
          );
        })}
      </div>
      {!list.length && <p className="muted">{t('ไม่พบสินค้าในหมวดนี้', 'No matching parts')}</p>}
    </section>
  );
}
