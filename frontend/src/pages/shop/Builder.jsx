import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BuildActions from '../../components/BuildActions.jsx';
import CategoryIcon from '../../components/CategoryIcon.jsx';
import GameCheck from '../../components/GameCheck.jsx';
import PartPicker from '../../components/PartPicker.jsx';
import { Thumb } from '../../components/product.jsx';
import { baht } from '../../lib/format.js';
import { useLang } from '../../i18n.jsx';
import { GAMES } from '../../../../shared/games.js';
import { buildPower } from '../../../../shared/performance.js';
import { CATEGORIES } from '../../../../shared/catalog.js';
import { BUILD_SLOTS, USES, checkBuild, recommend } from '../../../../shared/pcBuilder.js';

export default function Builder({ products, build, setBuild, add, games, setGames }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const [use, setUse] = useState('gaming');
  const [budget, setBudget] = useState(30000);
  const [result, setResult] = useState(null);
  const [slot, setSlot] = useState(BUILD_SLOTS[0]); // หมวดที่กำลังเลือก

  // เปิดจากลิงก์ที่แชร์: ?parts=รหัสสินค้า,…
  const [params, setParams] = useSearchParams();
  const shared = params.get('parts');
  // ลิงก์ระบุโหมดได้ (?mode=manual|help) ถ้าไม่ระบุและยังไม่มีชิ้นส่วน เปิดตัวช่วยจัดไว้ให้ก่อน
  const mode = params.get('mode');
  const [auto, setAuto] = useState(() => (mode ? mode === 'help' : !shared && !Object.values(build).some(Boolean)));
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

  const total = parts.reduce((s, p) => s + p.price, 0);
  const choose = (cat, id) => {
    setResult(null);
    setBuild({ ...build, [cat]: id });
  };
  const openSlot = (cat) => {
    setSlot(cat);
    // จอแคบ รายการชิ้นส่วนอยู่ใต้สรุป จึงเลื่อนลงไปให้
    if (window.matchMedia('(max-width: 900px)').matches) {
      setTimeout(() => document.querySelector('.picker')?.scrollIntoView({ behavior: 'smooth' }));
    }
  };
  const following = [...BUILD_SLOTS.slice(BUILD_SLOTS.indexOf(slot) + 1), ...BUILD_SLOTS].find((cat) => cat !== slot && !picked[cat]);
  const blocked = !parts.length || warnings.length > 0;
  const buy = () => { add(parts.map((p) => p.id)); navigate('/cart'); };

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
      <div className="mode-tabs" role="group" aria-label={t('วิธีจัดสเปค', 'Build mode')}>
        <button type="button" className={auto ? '' : 'on'} aria-pressed={!auto} onClick={() => setAuto(false)}>{t('เลือกเอง', 'Pick parts')}</button>
        <button type="button" className={auto ? 'on' : ''} aria-pressed={auto} onClick={() => setAuto(true)}>{t('ไม่รู้สเปค ให้ระบบจัด', 'Build it for me')}</button>
      </div>
      {auto && (
        <form className="panel wizard" onSubmit={suggest}>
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
      )}

      <div className="builder">
        <aside className="panel build-summary">
          <div className="build-total"><span>{t('ยอดรวม', 'Total')} <small className="muted">{parts.length}/{BUILD_SLOTS.length}</small></span><b>{baht(total)}</b></div>
          <ul>
            {BUILD_SLOTS.map((cat) => {
              const p = picked[cat];
              return (
                <li key={cat} className={cat === slot ? 'on' : ''}>
                  <button type="button" className="slot-open" aria-current={cat === slot} onClick={() => openSlot(cat)}>
                    {p ? <Thumb product={p} /> : <span className="thumb slot-empty"><CategoryIcon category={cat} size={26} /></span>}
                    <span>
                      <small>{t(CATEGORIES[cat])}</small>
                      {p ? <><b>{p.name}</b><em>{baht(p.price)}</em></> : <i>+ {t('เลือก', 'Choose')}</i>}
                    </span>
                  </button>
                  {p && <button type="button" className="slot-remove" aria-label={t(`เอา${CATEGORIES[cat].th}ออก`, `Remove ${CATEGORIES[cat].en}`)} onClick={() => choose(cat, null)}>✕</button>}
                </li>
              );
            })}
          </ul>
          {warnings.length > 0 && <ul className="error">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          {needGpu && <p className="stock low">{t('ซีพียูรุ่นนี้ไม่มีการ์ดจอในตัว ต้องเลือกการ์ดจอด้วยจึงจะแสดงภาพได้', 'This CPU has no built-in graphics; add a graphics card to get a picture')}</p>}
          <button type="button" disabled={blocked} onClick={buy}>{t('ใส่ตะกร้าทั้งชุด', 'Add the whole build to cart')}</button>
        </aside>
        <PartPicker key={slot} category={slot} products={products} picked={picked} choose={(id) => choose(slot, id)}
          next={following && { category: following, go: () => openSlot(following) }} />
      </div>

      <GameCheck power={buildPower(picked)} games={games} empty={!parts.length} />
      {parts.length > 0 && <BuildActions parts={parts} warnings={warnings} />}
      <div className="buy-bar">
        <div className="price">{baht(total)}</div>
        <button type="button" disabled={blocked} onClick={buy}>{t('ใส่ตะกร้าทั้งชุด', 'Add to cart')}</button>
      </div>
    </>
  );
}
