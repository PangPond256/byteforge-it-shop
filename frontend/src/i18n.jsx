import { createContext, useContext, useEffect, useState } from 'react';

const LangContext = createContext(null);

export function getLang() {
  const saved = localStorage.getItem('lang');
  if (saved === 'th' || saved === 'en') return saved;
  return navigator.language?.startsWith('th') ? 'th' : 'en';
}

export function LangProvider({ children }) {
  const [lang, setLang] = useState(getLang);
  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
    document.title = lang === 'th' ? 'ByteForge — อุปกรณ์ไอทีและจัดสเปคคอม' : 'ByteForge — IT hardware & PC builder';
  }, [lang]);
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const { lang, setLang } = useContext(LangContext);
  // t('ข้อความไทย', 'English text') และ t(ป้าย) สำหรับ { th, en }
  const t = (th, en) => (typeof th === 'object' ? th?.[lang] ?? th?.th ?? '' : lang === 'en' ? en : th);
  return { lang, setLang, t };
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang" role="group" aria-label="Language">
      {[['th', 'ไทย'], ['en', 'EN']].map(([code, label]) => (
        <button key={code} className={lang === code ? 'on' : ''} aria-pressed={lang === code}
          onClick={() => setLang(code)}>{label}</button>
      ))}
    </div>
  );
}
