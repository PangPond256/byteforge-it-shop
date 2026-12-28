// โครงหน้าร้าน: แถบบน เส้นทางหน้า และแชต
import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Bell from '../../components/Bell.jsx';
import CategoryMenu from '../../components/CategoryMenu.jsx';
import Chat from '../../components/chat/Chat.jsx';
import Footer from '../../components/Footer.jsx';
import Sidebar from '../../components/Sidebar.jsx';
import TopBar from '../../components/TopBar.jsx';
import { CartIcon, GridIcon, HomeIcon, TruckIcon, UserIcon, WrenchIcon } from '../../components/icons.jsx';
import { useCompare } from '../../hooks/useCompare.js';
import { useCart } from '../../hooks/useCart.js';
import { useToast } from '../../hooks/useToast.jsx';
import { LangSwitch, useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import About from './About.jsx';
import Account, { SignIn } from './Account.jsx';
import Articles, { Article } from './Articles.jsx';
import Builder from './Builder.jsx';
import Cart from './Cart.jsx';
import Claim from './Claim.jsx';
import Catalog from './Catalog.jsx';
import Compare, { CompareBar } from './Compare.jsx';
import Home from './Home.jsx';
import Product from './Product.jsx';
import Sets from './Sets.jsx';
import Track from './Track.jsx';
import Wishlist from './Wishlist.jsx';
import { WishlistContext, useWishlist } from '../../hooks/useWishlist.js';

export default function Shop() {
  const { t } = useLang();
  const [products, setProducts] = useState(null);
  const [build, setBuild] = useState({}); // { หมวด: id }
  const [games, setGames] = useState([]); // เกมที่เลือกในหน้าจัดสเปค
  const [lastOrder, setLastOrder] = useState(null);
  const [toastView, toast] = useToast();
  const [chatOpen, setChatOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false); // popup เข้าสู่ระบบ/สมัครสมาชิก
  const [draft, setDraft] = useState('');
  const cart = useCart(products, toast);
  const compare = useCompare(products, toast);
  const wishlist = useWishlist(toast);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]); // เปลี่ยนหน้าแล้วเริ่มจากบนสุด
  const [me, setMe] = useState(); // undefined = กำลังโหลด, null = ยังไม่เข้าสู่ระบบ
  useEffect(() => { api('/api/account/me').then((r) => setMe(r.customer)).catch(() => setMe(null)); }, []);

  const reload = useCallback(
    () => api('/api/products').then(setProducts).catch((e) => toast(e.message)), [toast]);
  useEffect(() => { reload(); }, [reload]);

  // เข้าด้วยรหัสชั่วคราว พาไปหน้าตั้งรหัสใหม่
  useEffect(() => { if (me?.mustChange && pathname !== '/account') navigate('/account'); }, [me, pathname, navigate]);

  // แถบซ้ายอยู่เฉพาะหน้าเลือกสินค้า หน้าแรกเป็นหน้าร้านเต็มความกว้าง
  const browsing = pathname === '/products' || pathname.startsWith('/product/');

  // ความสูงแถบบน ให้กล่องที่ลอยค้างจอวางใต้แถบพอดี
  const measureHeader = useCallback((header) => {
    if (!header) return undefined;
    const watcher = new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`));
    watcher.observe(header);
    return () => watcher.disconnect();
  }, []);
  // ยังไม่เข้าสู่ระบบ: เปิด popup ทับหน้าที่ดูอยู่
  const openSignIn = (e) => {
    if (me !== null || pathname === '/account') return;
    e.preventDefault();
    setSigningIn(true);
  };
  const askAI = (question) => {
    setDraft(question);
    setChatOpen(true);
  };
  const ordered = (order) => {
    cart.clear();
    setLastOrder(order);
    reload();
  };

  return (
    <WishlistContext.Provider value={wishlist}>
      <TopBar />
      <header className="shop-header" ref={measureHeader}>
        <Link className="logo" to="/">Byte<b>Forge</b></Link>
        <div className="actions">
          <NavLink to="/track" className="icon-link" title={t('คำสั่งซื้อและประกัน', 'Orders & warranty')}>
            <TruckIcon /><small>{t('ติดตาม', 'Track')}</small>
          </NavLink>
          <NavLink to="/account" className="icon-link in-tabbar" onClick={openSignIn} title={me ? me.name || me.username : t('เข้าสู่ระบบ / สมัครสมาชิก', 'Sign in / sign up')}>
            <UserIcon /><small>{me ? (me.name.split(' ')[0] || me.username) : t('สมาชิก', 'Sign in')}</small>
          </NavLink>
          {me && !me.mustChange && <Bell key={me.username || me.phone} url="/api/account/notifications" link={(n) => (n.kind === 'claim_status' ? '/claim' : '/track')} />}
          <NavLink to="/cart" className="icon-link in-tabbar" title={t('ตะกร้าสินค้า', 'Cart')}>
            <CartIcon /><small>{t('ตะกร้า', 'Cart')}</small>
            {cart.count > 0 && <span className="badge">{cart.count}</span>}
          </NavLink>
          <LangSwitch />
        </div>
        <nav>
          <CategoryMenu products={products ?? []} />
          <div className="nav-links">
          <NavLink to="/" end className="in-tabbar">{t('หน้าแรก', 'Home')}</NavLink>
          <NavLink to="/products" className="in-tabbar">{t('สินค้า', 'Products')}</NavLink>
          <NavLink to="/build" className="in-tabbar">{t('จัดสเปคคอม', 'PC builder')}</NavLink>
          <NavLink to="/sets">{t('เซตคอม', 'PC sets')}</NavLink>
          <NavLink to="/articles">{t('บทความ', 'Articles')}</NavLink>
          <NavLink to="/wishlist">♥ {t('โปรด', 'Saved')}{wishlist.count > 0 && ` (${wishlist.count})`}</NavLink>
          <NavLink to="/about">{t('ติดต่อเรา', 'Contact')}</NavLink>
          </div>
        </nav>
      </header>
      <div className={browsing && products ? 'shell with-side' : ['/', '/build', '/sets'].includes(pathname) ? 'shell home' : 'shell'}>
      {browsing && products && <Sidebar products={products} />}
      <main>
        {!products ? <p className="muted">{t('กำลังโหลด…', 'Loading…')}</p> : (
          <Routes>
            <Route index element={<Home products={products} add={cart.add} compare={compare} openChat={() => setChatOpen(true)} setBuild={setBuild} />} />
            <Route path="products" element={<Catalog products={products} add={cart.add} compare={compare} />} />
            <Route path="wishlist" element={<Wishlist products={products} add={cart.add} compare={compare} />} />
            <Route path="compare" element={<Compare compare={compare} add={cart.add} />} />
            <Route path="account" element={<Account me={me} setMe={setMe} toast={toast} />} />
            <Route path="product/:id" element={<Product products={products} add={cart.add} compare={compare} askAI={askAI} />} />
            <Route path="build" element={
              <Builder products={products} build={build} setBuild={setBuild} add={cart.add} games={games} setGames={setGames} />} />
            <Route path="sets" element={<Sets products={products} add={cart.add} setBuild={setBuild} />} />
            <Route path="articles" element={<Articles />} />
            <Route path="articles/:id" element={<Article />} />
            <Route path="about" element={<About />} />
            <Route path="cart" element={
              <Cart rows={cart.rows} setQty={cart.setQty} toast={toast} reload={reload} done={ordered} me={me} />} />
            <Route path="track" element={<Track lastOrder={lastOrder} me={me} setMe={setMe} />} />
            <Route path="claim" element={<Claim me={me} setMe={setMe} />} />
            <Route path="*" element={<><p>{t('ไม่พบหน้าที่ต้องการ', 'Page not found')}</p><p><Link className="cta" to="/">{t('กลับหน้าแรก', 'Back to home')}</Link></p></>} />
          </Routes>
        )}
      </main>
      </div>
      <Footer />
      <nav className="tab-bar" aria-label={t('เมนูหลัก', 'Main menu')}>
        <NavLink to="/" end><HomeIcon />{t('หน้าแรก', 'Home')}</NavLink>
        <NavLink to="/products"><GridIcon />{t('สินค้า', 'Products')}</NavLink>
        <NavLink to="/build" className="main-tab"><span><WrenchIcon /></span>{t('จัดสเปค', 'Build')}</NavLink>
        <NavLink to="/cart">
          <CartIcon />{t('ตะกร้า', 'Cart')}
          {cart.count > 0 && <span className="badge">{cart.count}</span>}
        </NavLink>
        <NavLink to="/account" onClick={openSignIn}><UserIcon />{me ? t('บัญชี', 'Account') : t('สมาชิก', 'Sign in')}</NavLink>
      </nav>
      <CompareBar compare={compare} />
      <Chat url="/api/chat" title={t('ถามผู้ช่วย AI', 'Ask the AI')} products={products} add={cart.add}
        open={chatOpen} setOpen={setChatOpen} draft={draft} setDraft={setDraft}
        suggestions={[
          t('มีการ์ดจอรุ่นไหนบ้าง', 'Which graphics cards do you have?'),
          t('งบ 30,000 จัดคอมเล่นเกมให้หน่อย', 'Build me a gaming PC for 30,000 baht'),
          t('แรมในร้านมีแบบไหนบ้าง', 'What RAM do you sell?'),
        ]} />
      {signingIn && !me && (
        <dialog className="auth-dialog" ref={(d) => { if (d && !d.open) d.showModal(); }} onClose={() => setSigningIn(false)}
          aria-label={t('เข้าสู่ระบบ / สมัครสมาชิก', 'Sign in / sign up')}>
          <button type="button" className="close" aria-label={t('ปิด', 'Close')} onClick={(e) => e.target.closest('dialog').close()}>✕</button>
          <SignIn toast={toast} setMe={(customer) => {
            setMe(customer);
            setSigningIn(false);
          }} />
        </dialog>
      )}
      {toastView}
    </WishlistContext.Provider>
  );
}
