// ผลเทียบเครื่องกับสเปคเกม: ใช้ทั้งหน้าจัดสเปค (เกมที่เลือก) และหน้าโน้ตบุ๊ก (ทุกเกม)
import { useLang } from '../i18n.jsx';
import { GAMES, checkGame } from '../../../shared/games.js';
import { usageOf } from '../../../shared/performance.js';

const VERDICT = {
  rec: ['ok', '✓ ผ่านสเปคแนะนำ', '✓ Meets recommended'],
  min: ['fair', '△ ผ่านขั้นต่ำ ควรปรับภาพต่ำ', '△ Meets minimum; lower the settings'],
  no: ['bad', '✕ ไม่ถึงสเปคขั้นต่ำ', '✕ Below minimum'],
  unknown: ['na', '? ประเมินไม่ได้', '? Cannot tell'],
};

export default function GameCheck({ power, games, empty }) {
  const { lang, t } = useLang();
  const list = games ? GAMES.filter((g) => games.includes(g.id)) : GAMES;
  const usage = usageOf(power, lang);
  if (empty) return null;

  return (
    <section className="panel game-check">
      <h3>{t('เครื่องนี้ใช้ทำอะไรได้', 'What this machine can do')}</h3>
      {usage
        ? <p><b>{t('เหมาะกับ', 'Good for')}:</b> {usage}</p>
        : <p className="muted">{t('เลือกซีพียูและการ์ดจอก่อน จึงจะประเมินได้', 'Pick a CPU and graphics first')}</p>}
      {list.map((game) => {
        const { level, weak } = checkGame(game, power, lang);
        const [tone, th, en] = VERDICT[level];
        return (
          <details key={game.id}>
            <summary>
              <b>{game.name}</b>
              <span className={`verdict ${tone}`}>{t(th, en)}</span>
              {weak.length > 0 && (
                <small>{level === 'no' ? t('ที่ไม่ถึง', 'Too weak')
                  : level === 'min' ? t('จะถึงสเปคแนะนำต้องอัปเกรด', 'Upgrade for recommended')
                    : t('ไม่มีข้อมูล', 'No data for')}: {weak.join(', ')}</small>
              )}
            </summary>
            <small>{t('ขั้นต่ำ', 'Minimum')}: {game.min.text}</small>
            <small>{t('แนะนำ', 'Recommended')}: {game.rec ? game.rec.text : t('ผู้พัฒนาไม่ได้ประกาศ', 'Not published')}</small>
            <small><a href={game.source} target="_blank" rel="noreferrer">{t('ที่มาของสเปค', 'Source')}</a></small>
          </details>
        );
      })}
      {list.length > 0 && (
        <small className="muted">{t('เทียบกับสเปคที่ผู้พัฒนาประกาศ โดยร้านประเมินความแรงของชิปเอง ไม่ใช่การรับประกันเฟรมเรต และต้องมีพื้นที่ดิสก์พอสำหรับเกม',
          'Compared with publisher requirements using our own chip estimates. Not a frame-rate guarantee; check free disk space too.')}</small>
      )}
    </section>
  );
}
