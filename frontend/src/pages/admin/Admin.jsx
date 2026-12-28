import { useCallback, useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import Bell from '../../components/Bell.jsx';
import Chat from '../../components/chat/Chat.jsx';
import Field from '../../components/Field.jsx';
import { useToast } from '../../hooks/useToast.jsx';
import { LangSwitch, useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import Activity from './Activity.jsx';
import Articles from './Articles.jsx';
import Banners from './Banners.jsx';
import Categories from './Categories.jsx';
import Claims from './Claims.jsx';
import Coupons from './Coupons.jsx';
import Reviews from './Reviews.jsx';
import Dashboard from './Dashboard.jsx';
import Members from './Members.jsx';
import Moves from './Moves.jsx';
import Orders from './Orders.jsx';
import Products from './Products.jsx';
import Reports from './Reports.jsx';
import Service from './Service.jsx';
import Sets from './Sets.jsx';
import StockCount from './StockCount.jsx';
import Tiles from './Tiles.jsx';
import { MENU } from './menu.js';

// กดการแจ้งเตือนแล้วไปหน้าที่ต้องจัดการ
const eventPage = ({ kind }) => ({
  claim_new: '/admin/claims', low_stock: '/admin/products?filter=low', sold_out: '/admin/products?filter=out', slip: '/admin/orders?status=slips',
  problem: '/admin/orders?status=disputed', reset_request: '/admin/members', order_new: '/admin/orders', order_expired: '/admin/orders', review_new: '/admin/reviews',
}[kind] ?? '/admin/orders');

const pageAt = (path) => MENU.flatMap((g) => g.pages).find((p) => p.path === path.replace(/\/$/, '')) ?? MENU[0].pages[0];

// โครงหลังบ้าน: เข้าสู่ระบบ เมนูซ้าย หัวหน้าเพจ เส้นทาง และแชต
export default function Admin() {
  const { t } = useLang();
  const { pathname } = useLocation();
  const [loggedIn, setLoggedIn] = useState(null);
  const [summary, setSummary] = useState(null);
  const [toastView, toast] = useToast();
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [menuOpen, setMenuOpen] = useState(false); // ใช้เฉพาะจอมือถือ
  useEffect(() => setMenuOpen(false), [pathname]);

  const handle = useCallback((err) => {
    if (err.status === 401) setLoggedIn(false);
    else toast(err.message);
  }, [toast]);

  // ตัวเลขงานค้างบนเมนู โหลดใหม่เมื่อเปลี่ยนหน้าและทุก 30 วินาที
  const refresh = useCallback(() => api('/api/admin/summary').then((s) => {
    setSummary(s);
    setLoggedIn(true);
  }).catch((e) => {
    if (e.status === 401) setLoggedIn(false);
    else {
      setLoggedIn((v) => v ?? false);
      toast(e.message);
    }
  }), [toast]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, [refresh, pathname]);

  async function login(e) {
    e.preventDefault();
    try {
      await api('/api/login', Object.fromEntries(new FormData(e.target)));
      await refresh();
    } catch (err) {
      toast(err.message);
    }
  }

  async function logout() {
    await api('/api/logout', {}).catch(handle);
    setLoggedIn(false);
  }

  const page = pageAt(pathname);
  const pending = MENU.flatMap((g) => g.pages).reduce((sum, p) => sum + (p.count?.(summary) || 0), 0);

  return (
    <>
      <header className="admin-top">
        <span className="logo">Byte<b>Forge</b> <small>{t('หลังบ้าน', 'Admin')}</small></span>
        <nav>
          <a href="/" target="_blank" rel="noreferrer">{t('ดูหน้าร้าน ↗', 'View shop ↗')}</a>
          {loggedIn && <Bell url="/api/admin/notifications" link={eventPage} />}
          <LangSwitch />
          {loggedIn && <button onClick={logout}>{t('ออกจากระบบ', 'Sign out')}</button>}
        </nav>
      </header>
      {loggedIn === false && (
        <main>
          <form className="form login panel" onSubmit={login}>
            <h2>{t('เข้าสู่ระบบผู้ดูแล', 'Administrator sign in')}</h2>
            <p className="muted">{t('สำหรับพนักงานร้านเท่านั้น ลูกค้าสมัครและเข้าสู่ระบบที่ไอคอน "สมาชิก" ในหน้าร้าน',
              'Shop staff only. Customers sign in with the "Account" icon in the shop.')}</p>
            <label>{t('ชื่อผู้ใช้', 'Username')}<input name="username" defaultValue="admin" autoComplete="username" required /></label>
            <Field label={t('รหัสผ่าน', 'Password')} name="password" type="password" autoComplete="current-password" required />
            <button>{t('เข้าสู่ระบบ', 'Sign in')}</button>
          </form>
        </main>
      )}
      {loggedIn && (
        <div className="admin-shell">
          <button type="button" className="menu-toggle" aria-expanded={menuOpen} aria-controls="admin-menu" onClick={() => setMenuOpen(!menuOpen)}>
            <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span> {t('เมนู', 'Menu')} · {t(...page.name)}
            {pending > 0 && <b className="count">{pending}</b>}
          </button>
          <aside id="admin-menu" className={menuOpen ? 'admin-menu open' : 'admin-menu'} aria-label={t('เมนูหลังบ้าน', 'Admin menu')}>
            {MENU.map((group) => (
              <div key={group.title[0]}>
                <small>{t(...group.title)}</small>
                {group.pages.map((p) => {
                  const n = p.count?.(summary);
                  return (
                    <NavLink key={p.path} to={p.path} end onClick={() => setMenuOpen(false)}>
                      <span aria-hidden="true">{p.icon}</span>{t(...p.name)}
                      {n > 0 && <b className="count">{n}</b>}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </aside>
          <main className="admin-main">
            <div className="page-head">
              <h1><span aria-hidden="true">{page.icon}</span> {t(...page.name)}</h1>
              <p className="muted">{t(...page.help)}</p>
            </div>
            <Routes>
              <Route index element={<Dashboard summary={summary} />} />
              <Route path="products" element={<Products handle={handle} toast={toast} />} />
              <Route path="categories" element={<Categories handle={handle} toast={toast} />} />
              <Route path="promotions" element={<><Banners handle={handle} toast={toast} /><Tiles handle={handle} toast={toast} /></>} />
              <Route path="sets" element={<Sets handle={handle} toast={toast} />} />
              <Route path="articles" element={<Articles handle={handle} toast={toast} />} />
              <Route path="orders" element={<Orders handle={handle} onChange={refresh} />} />
              <Route path="claims" element={<Claims handle={handle} />} />
              <Route path="members" element={<Members handle={handle} onChange={refresh} />} />
              <Route path="coupons" element={<Coupons handle={handle} toast={toast} />} />
              <Route path="reviews" element={<Reviews handle={handle} />} />
              <Route path="service" element={<Service handle={handle} toast={toast} />} />
              <Route path="sales" element={<Reports handle={handle} />} />
              <Route path="count" element={<StockCount handle={handle} toast={toast} />} />
              <Route path="activity" element={<Activity handle={handle} />} />
              <Route path="moves" element={<Moves handle={handle} />} />
            </Routes>
          </main>
        </div>
      )}
      {loggedIn && (
        <Chat url="/api/admin/chat" title={t('ผู้ช่วยผู้ดูแล', 'Admin assistant')}
          open={chatOpen} setOpen={setChatOpen} draft={draft} setDraft={setDraft}
          suggestions={[
            t('สินค้าไหนควรสั่งเติม', 'What should I restock?'),
            t('สรุปยอดขาย 7 วันล่าสุด', 'Summarise the last 7 days of sales'),
            t('มีคำสั่งซื้อค้างอะไรบ้าง', 'Which orders are still open?'),
          ]} />
      )}
      {toastView}
    </>
  );
}
