// เซตคอมที่ร้านจัดไว้ ราคาและสถานะของคิดจากสินค้าปัจจุบัน
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { baht } from '../../lib/format.js';
import { CATEGORIES } from '../../../../shared/catalog.js';
import { BUILD_SLOTS, checkBuild } from '../../../../shared/pcBuilder.js';

export default function Sets({ products, add, setBuild }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const [sets, setSets] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/sets').then(setSets).catch((e) => setError(e.message)); }, []);

  return (
    <>
      <h1>{t('เซตคอมจากร้าน', 'PC sets from the shop')}</h1>
      <p className="muted">{t('ชุดที่ร้านจัดไว้ให้ กดใส่ตะกร้าทั้งชุดหรือนำไปปรับชิ้นส่วนต่อได้', 'Builds put together by the shop. Add a whole set to the cart or customise it.')}</p>
      {error && <p className="error">{error}</p>}
      {sets && !sets.length && <p>{t('ร้านยังไม่ได้จัดเซต', 'No sets yet')} · <Link to="/build">{t('จัดสเปคเอง', 'Build your own')} →</Link></p>}
      <div className="sets">
        {sets?.map((set) => {
          const chosen = {};
          for (const slot of BUILD_SLOTS) {
            const product = products.find((p) => p.id === set.parts[slot]);
            if (product) chosen[slot] = product;
          }
          const parts = Object.values(chosen);
          const complete = parts.length === Object.keys(set.parts).length && parts.every((p) => p.stock > 0);
          const warnings = checkBuild(chosen, lang);
          const cover = [chosen.case, chosen.gpu, ...parts].find((p) => p?.images.length);
          return (
            <article className="set shop-set" key={set.id}>
              <header>
                <h3>{(lang === 'en' && set.name_en) || set.name}</h3>
                <span>{baht(parts.reduce((sum, p) => sum + p.price, 0))}</span>
              </header>
              {cover && <img className="set-cover" src={`/api/images/${cover.images[0]}`} alt="" />}
              {set.note && <p className="muted">{(lang === 'en' && set.note_en) || set.note}</p>}
              <ul>
                {BUILD_SLOTS.filter((slot) => chosen[slot]).map((slot) => (
                  <li key={slot}><small>{t(CATEGORIES[slot])}</small><Link to={`/product/${chosen[slot].id}`}>{chosen[slot].name}</Link></li>
                ))}
              </ul>
              {!complete && <p className="error">{t('มีชิ้นส่วนหมดหรือเลิกขาย ปรับชิ้นส่วนก่อนสั่ง', 'A part is sold out or discontinued; customise before ordering')}</p>}
              {warnings.map((w) => <p className="error" key={w}>⚠️ {w}</p>)}
              <div>
                <button disabled={!complete || warnings.length > 0} onClick={() => add(parts.map((p) => p.id))}>{t('ใส่ตะกร้าทั้งชุด', 'Add the set to cart')}</button>
                <button className="secondary" onClick={() => {
                  setBuild(Object.fromEntries(Object.entries(chosen).map(([slot, p]) => [slot, p.id])));
                  navigate('/build');
                }}>{t('ปรับชิ้นส่วน', 'Customise')}</button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
