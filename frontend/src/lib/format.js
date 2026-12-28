export const baht = (n) => '฿' + Number(n).toLocaleString('th-TH');
export const time = (value, lang) => new Date(value).toLocaleString(lang === 'en' ? 'en-GB' : 'th-TH');
export const day = (value, lang) => new Date(value).toLocaleDateString(lang === 'en' ? 'en-GB' : 'th-TH', { dateStyle: 'medium' });
