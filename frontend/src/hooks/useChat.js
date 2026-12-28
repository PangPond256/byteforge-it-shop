import { useEffect, useState } from 'react';
import { useLang } from '../i18n.jsx';
import { api, apiStream } from '../lib/api.js';

// สถานะของบทสนทนาหนึ่งห้อง (ประวัติเก็บที่เซิร์ฟเวอร์)
export function useChat(url, setDraft, add) {
  const { t } = useLang();
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api(url).then(setMessages).catch(() => {}); }, [url]);

  async function send(content) {
    const message = content.trim();
    if (!message || busy) return;
    const before = messages;
    const reply = { role: 'assistant', content: '', cards: [] };
    const show = () => setMessages([...before, { role: 'user', content: message }, { ...reply }]);
    show();
    setDraft('');
    setError('');
    setBusy(true);
    try {
      let finished = false;
      await apiStream(url, { message }, (event) => {
        if (event.type === 'cards') reply.cards = event.cards;
        else if (event.type === 'add') add?.(event.ids, event.qty);
        else if (event.type === 'text') reply.content += event.text;
        else if (event.type === 'error') throw new Error(event.error);
        else if (event.type === 'done') finished = true;
        show();
      });
      if (!finished) throw new Error(t('การเชื่อมต่อขาดกลางคัน', 'The connection was interrupted'));
    } catch (e) {
      // ส่งไม่สำเร็จ: คืนข้อความกลับไปในช่องพิมพ์
      setMessages(before);
      setDraft(message);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    try {
      await api(`${url}/reset`, {});
      setMessages([]);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  return { messages, busy, error, send, reset };
}
