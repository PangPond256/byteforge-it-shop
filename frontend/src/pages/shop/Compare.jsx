// เปรียบเทียบสเปคสินค้าแบบเคียงกัน
import { Link, useLocation } from 'react-router-dom';
import { Price, Stock, Thumb } from '../../components/product.jsx';
import { useLang } from '../../i18n.jsx';
import { specRows } from '../../lib/specs.js';

export function CompareBar({ compare }) {
  const { t } = useLang();
  const { pathname } = useLocation();
  if (!compare.items.length || pathname === '/compare') return null;
  return (
    <div className="compare-bar">
      <span>{t(`เลือกเปรียบเทียบ ${compare.items.length}/3`, `Comparing ${compare.items.length}/3`)}</span>
      {compare.items.length > 1
        ? <Link className="cta" to="/compare">{t('เปรียบเทียบ', 'Compare')}</Link>
        : <small>{t('เลือกอีกอย่างน้อย 1 รุ่น', 'Pick at least one more')}</small>}
      <button className="secondary" onClick={compare.clear}>{t('ล้าง', 'Clear')}</button>
    </div>
  );
}

export default function Compare({ compare, add }) {
  const { lang, t } = useLang();
  const { items } = compare;
  if (items.length < 2) {
    return <><h2>{t('เปรียบเทียบสินค้า', 'Compare products')}</h2><p>{t('เลือกสินค้าหมวดเดียวกันอย่างน้อย 2 รุ่น', 'Pick at least two products of one category')} <Link to="/products">{t('ไปเลือกสินค้า', 'Browse products')}</Link></p></>;
  }

  const specs = items.map((p) => new Map(specRows(p, lang, t)));
  const names = [...new Set(specs.flatMap((m) => [...m.keys()]))];

  return (
    <>
      <h2>{t('เปรียบเทียบสินค้า', 'Compare products')}</h2>
      <div className="scroll">
        <table className="compare">
          <thead>
            <tr>
              <th />
              {items.map((p) => (
                <td key={p.id}>
                  <Link to={`/product/${p.id}`}><Thumb product={p} /><b>{p.name}</b></Link>
                  <Price product={p} />
                  <Stock stock={p.stock} />
                  <div className="actions">
                    <button disabled={!p.stock} onClick={() => add([p.id])}>{t('หยิบใส่ตะกร้า', 'Add to cart')}</button>
                    <button className="secondary" onClick={() => compare.toggle(p)}>{t('เอาออก', 'Remove')}</button>
                  </div>
                </td>
              ))}
            </tr>
          </thead>
          <tbody>
            {names.map((name) => {
              const values = specs.map((m) => m.get(name) ?? '—');
              return (
                <tr key={name} className={new Set(values).size > 1 ? 'differs' : ''}>
                  <th>{name}</th>
                  {values.map((v, i) => <td key={items[i].id}>{v}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">{t('แถวที่ไฮไลต์คือจุดที่ต่างกัน', 'Highlighted rows show the differences')}</p>
    </>
  );
}
