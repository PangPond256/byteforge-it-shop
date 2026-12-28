// เลือกโน้ตบุ๊กตามงบ: แสดงเฉพาะช่วงราคาที่มีของจริงในสต็อก
import { Link } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';
import { CATEGORIES } from '../../../shared/catalog.js';
import CategoryIcon from './CategoryIcon.jsx';

const RANGES = [[0, 20000], [20001, 30000], [30001, 50000], [50001, 0]]; // 0 = ไม่จำกัด

export default function BudgetPicks({ products }) {
  const { t } = useLang();
  if (CATEGORIES.notebook?.active === false) return null;
  const stock = products.filter((p) => p.category === 'notebook' && p.stock > 0);
  const ranges = RANGES
    .map(([min, max]) => ({ min, max, items: stock.filter((p) => p.price >= min && (!max || p.price <= max)) }))
    .filter((r) => r.items.length);
  if (!ranges.length) return null;

  return (
    <section>
      <div className="section-head"><h2>{t('โน้ตบุ๊กตามงบ', 'Notebooks by budget')}</h2></div>
      <div className="budgets">
        {ranges.map(({ min, max, items }) => (
          <Link key={min} to={`/products?category=notebook${min ? `&min=${min}` : ''}${max ? `&max=${max}` : ''}`}>
            <CategoryIcon category="notebook" size={28} />
            <b>{!min ? t(`ไม่เกิน ${baht(max)}`, `Up to ${baht(max)}`)
              : !max ? t(`${baht(min - 1)} ขึ้นไป`, `Over ${baht(min - 1)}`)
                : `${baht(min)} – ${baht(max)}`}</b>
            <small>{t(`${items.length} รุ่น`, `${items.length} models`)}</small>
          </Link>
        ))}
      </div>
    </section>
  );
}
