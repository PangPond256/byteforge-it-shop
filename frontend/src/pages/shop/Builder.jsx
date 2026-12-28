import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import BuildActions from '../../components/BuildActions.jsx';
import GameCheck from '../../components/GameCheck.jsx';
import { baht } from '../../lib/format.js';
import { useLang } from '../../i18n.jsx';
import { GAMES } from '../../../../shared/games.js';
import { buildPower } from '../../../../shared/performance.js';
import { CATEGORIES } from '../../../../shared/catalog.js';
import { BUILD_SLOTS, PART_HELP, USES, checkBuild, recommend } from '../../../../shared/pcBuilder.js';

export default function Builder({ products, build, setBuild, add, games, setGames }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const [use, setUse] = useState('gaming');
  const [budget, setBudget] = useState(30000);
  const [result, setResult] = useState(null);

  // เปิดจากลิงก์ที่แชร์: ?parts=รหัสสินค้า,…
  const [params, setParams] = useSearchParams();
  const shared = params.get('parts');
  useEffect(() => {
    if (!shared) return;
    const ids = shared.split(',').map(Number);
    setBuild(Object.fromEntries(products.filter((p) => ids.includes(p.id) && BUILD_SLOTS.includes(p.category))
      .map((p) => [p.category, p.id])));
    setParams({}, { replace: true });
  }, [shared, products, setBuild, setParams]);

  const picked = Object.fromEntries(BUILD_SLOTS
    .map((cat) => [cat, products.find((p) => p.id === build[cat] && p.stock > 0)])
    .filter(([, p]) => p));
  const parts = Object.values(picked);
  const warnings = checkBuild(picked, lang);
  const needGpu = picked.cpu && !picked.cpu.igpu && !picked.gpu;

  function suggest(e) {
    e.preventDefault();
    const r = recommend(products, use, Number(budget), lang, games);
    setResult(r);
    if (r.parts) setBuild(Object.fromEntries(Object.entries(r.parts).map(([cat, p]) => [cat, p.id])));
  }

  const toggle = (id) => {
    setResult(null);
    setGames(games.includes(id) ? games.filter((g) => g !== id) : [...games, id]);
  };

  return (
    <>
      <h2>{t('จัดสเปคคอม', 'PC builder')}</h2>
      <form className="panel wizard" onSubmit={suggest}>
        <h3>{t('ไม่รู้จะเริ่มยังไง? ให้ระบบจัดให้', 'Not sure where to start? Let us build it')}</h3>
        <p><b>1.</b> {t('จะเอาคอมไปทำอะไร', 'What will you use the PC for?')}</p>
        <div className="choices">
          {Object.entries(USES).map(([key, u]) => (
            <label key={key} className={use === key ? 'on' : ''}>
              <input type="radio" name="use" checked={use === key} onChange={() => setUse(key)} />
              <b>{t(u.name)}</b><small>{t(u.note)}</small>
            </label>
          ))}
        </div>
        <p><b>2.</b> {t('งบประมาณเฉพาะตัวเครื่อง (ไม่รวมจอและอุปกรณ์เสริม)', 'Budget for the PC only (no monitor or accessories)')}</p>
        <div className="budget">
          <input type="number" min="1000" step="500" required value={budget}
            onChange={(e) => setBudget(e.target.value)} />
          <span>{t('บาท', 'baht')}</span>
        </div>
        <p><b>3.</b> {t('เกมที่อยากเล่น (ไม่เลือกก็ได้)', 'Games you want to play (optional)')}</p>
        <div className="game-picks">
          {GAMES.map((g) => (
            <label key={g.id} className={games.includes(g.id) ? 'on' : ''}>
              <input type="checkbox" checked={games.includes(g.id)} onChange={() => toggle(g.id)} />{g.name}
            </label>
          ))}
        </div>
        <button className="wizard-go">{t('จัดสเปคให้ฉัน', 'Build it for me')}</button>
        {result?.error && <p className="error">{result.error}{games.length > 0 && t(' (ลองเพิ่มงบหรือเอาเกมบางเกมออก)', ' (try a higher budget or fewer games)')}</p>}
        {result?.level === 'min' && <p className="stock low">{t('งบนี้จัดได้แค่ระดับผ่านขั้นต่ำของบางเกม ดูผลด้านล่าง', 'This budget only meets the minimum for some games; see below')}</p>}
        {result?.parts && <p className="success">{t(`จัดให้แล้ว รวม ${baht(result.total)} ดูและปรับได้ด้านล่าง`, `Done: ${baht(result.total)} in total. Review or change the parts below.`)}</p>}
      </form>

      <h3>{t('ชิ้นส่วนที่เลือก', 'Selected parts')}</h3>
      {BUILD_SLOTS.map((cat) => (
        <div className="slot" key={cat}>
          <div><b>{t(CATEGORIES[cat])}</b><small className="muted">{t(PART_HELP[cat])}</small></div>
          <select aria-label={t(CATEGORIES[cat])} value={picked[cat]?.id ?? ''}
            onChange={(e) => setBuild({ ...build, [cat]: Number(e.target.value) })}>
            <option value="">— {t('ไม่เลือก', 'None')} —</option>
            {products.filter((p) => p.category === cat).map((p) => (
              <option key={p.id} value={p.id} disabled={!p.stock}>
                {p.name} — {baht(p.price)}{p.stock ? '' : t(' (หมด)', ' (sold out)')}
              </option>
            ))}
          </select>
          {picked[cat] ? <Link to={`/product/${picked[cat].id}`}>{t('ดูสเปค', 'Specs')}</Link> : <span />}
        </div>
      ))}
      <ul className="error">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      {needGpu && <p className="stock low">{t('ซีพียูรุ่นนี้ไม่มีการ์ดจอในตัว ต้องเลือกการ์ดจอด้วยจึงจะแสดงภาพได้', 'This CPU has no built-in graphics; add a graphics card to get a picture')}</p>}
      <GameCheck power={buildPower(picked)} games={games} empty={!parts.length} />
      <div className="total">{t('รวม', 'Total')} <b>{baht(parts.reduce((s, p) => s + p.price, 0))}</b></div>
      <button disabled={!parts.length || warnings.length > 0}
        onClick={() => { add(parts.map((p) => p.id)); navigate('/cart'); }}>
        {t('ใส่ตะกร้าทั้งชุด', 'Add the whole build to cart')}
      </button>
      {parts.length > 0 && <BuildActions parts={parts} warnings={warnings} />}
    </>
  );
}
