// กระดิ่งแจ้งเตือน: โหลดใหม่ทุก 20 วินาที กดดูแล้วนับว่าอ่าน
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLang } from '../i18n.jsx';
import { api } from '../lib/api.js';
import { time } from '../lib/format.js';
import { describeEvent } from '../../../shared/events.js';
import { BellIcon } from './icons.jsx';

export default function Bell({ url, link }) {
  const { lang, t } = useLang();
  const [inbox, setInbox] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const { pathname } = useLocation();

  const load = useCallback(() => api(url).then(setInbox).catch(() => {}), [url]);
  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load, pathname]);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    const escape = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  function toggle() {
    setOpen(!open);
    // รายการที่ยังใหม่ยังไฮไลต์อยู่จนกว่าจะโหลดรอบถัดไป เหลือแค่ตัวเลขที่หายทันที
    if (!open && inbox.unread) {
      setInbox((v) => ({ ...v, unread: 0 }));
      api(`${url}/seen`, { upTo: inbox.items[0].id }).catch(() => {});
    }
  }

  const label = t('การแจ้งเตือน', 'Notifications');
  return (
    <div className="bell" ref={box}>
      <button type="button" className="bell-button" aria-expanded={open} onClick={toggle} title={label}
        aria-label={inbox.unread ? `${label} (${inbox.unread})` : label}>
        <BellIcon />
        {inbox.unread > 0 && <span className="badge">{inbox.unread > 99 ? '99+' : inbox.unread}</span>}
      </button>
      {open && (
        <div className="bell-panel">
          <b>{label}</b>
          {!inbox.items.length && <p className="muted">{t('ยังไม่มีการแจ้งเตือน', 'Nothing yet')}</p>}
          {inbox.items.map((item) => {
            const { icon, title, text } = describeEvent(item, lang);
            return (
              <Link key={item.id} to={link(item)} className={item.unread ? 'unread' : ''} onClick={() => setOpen(false)}>
                <span aria-hidden="true">{icon}</span>
                <span><strong>{title}</strong>{text && <span>{text}</span>}<small>{time(item.created_at, lang)}</small></span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
