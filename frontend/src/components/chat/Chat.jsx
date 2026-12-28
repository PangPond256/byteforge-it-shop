import { useEffect, useRef } from 'react';
import { useChat } from '../../hooks/useChat.js';
import { useLang } from '../../i18n.jsx';
import { ChatCards } from './ChatCards.jsx';
import { linkify } from './linkify.jsx';

export default function Chat({ url, title, suggestions, products, add, open, setOpen, draft, setDraft }) {
  const { t } = useLang();
  const { messages, busy, error, send, reset } = useChat(url, setDraft, add);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages, open]);

  if (!open) return <button className="chat-toggle" aria-label={title} title={title} onClick={() => setOpen(true)}>💬<span> {title}</span></button>;
  return (
    <section className="chat" aria-label={title}>
      <div className="chat-head">
        <b>{title}</b>
        <span>
          <button className="secondary" onClick={reset} disabled={busy || !messages.length}>
            {t('แชตใหม่', 'New chat')}
          </button>{' '}
          <button className="secondary" onClick={() => setOpen(false)} aria-label={t('ปิด', 'Close')}>✕</button>
        </span>
      </div>
      <div className="chat-body">
        {!messages.length && suggestions.map((s) => (
          <button key={s} className="secondary" onClick={() => send(s)}>{s}</button>
        ))}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.role === 'assistant'
              ? m.content ? linkify(m.content, products)
                : <span className="muted">{t('กำลังคิด… เครื่องอาจใช้เวลาสักครู่', 'Thinking… this can take a moment')}</span>
              : m.content}
            {m.role === 'assistant' && <ChatCards ids={m.cards} products={products} add={add} />}
          </div>
        ))}
        {error && <p className="error">{error}</p>}
        <div ref={end} />
      </div>
      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <input value={draft} maxLength="1000" placeholder={t('พิมพ์คำถาม…', 'Type your question…')}
          onChange={(e) => setDraft(e.target.value)} />
        <button disabled={busy}>{t('ส่ง', 'Send')}</button>
      </form>
      <small className="muted chat-note">
        {t('คำตอบจาก AI อาจผิดพลาดได้ โปรดตรวจราคาและสต็อกที่หน้าสินค้า · บทสนทนาเก็บไว้ 30 วัน',
          'AI answers can be wrong; check price and stock on the product page · Chats are kept for 30 days')}
      </small>
    </section>
  );
}
