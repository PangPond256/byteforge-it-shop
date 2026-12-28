// popup ยืนยันกลางจอ ใช้แทน confirm()/prompt() ของเบราว์เซอร์
// คืนค่า true/false หรือถ้ามีช่องกรอก คืนข้อความ (กดยกเลิก = null)
import { getLang } from '../i18n.jsx';

const el = (tag, props) => Object.assign(document.createElement(tag), props);

export function ask({ title, message, ok, danger = false, input }) {
  const en = getLang() === 'en';
  return new Promise((resolve) => {
    const dialog = el('dialog', { className: danger ? 'ask danger' : 'ask' });
    const form = el('form', { method: 'dialog' });
    const field = input === undefined ? null : el('input', { maxLength: 500, placeholder: input });
    // ปุ่มตกลงอยู่ก่อนในโค้ด เพื่อให้กด Enter ในช่องกรอก = ตกลง (CSS สลับให้อยู่ขวา)
    const yes = el('button', { value: 'yes', textContent: ok ?? (en ? 'Confirm' : 'ยืนยัน') });
    const no = el('button', { value: 'no', className: 'secondary', textContent: en ? 'Cancel' : 'ยกเลิก' });
    const actions = el('div', { className: 'ask-actions' });
    actions.append(yes, no);
    form.append(el('h3', { textContent: title }), ...(message ? [el('p', { textContent: message })] : []), ...(field ? [field] : []), actions);
    dialog.append(form);
    dialog.setAttribute('aria-label', title);
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      const agreed = dialog.returnValue === 'yes';
      dialog.remove();
      resolve(field ? (agreed ? field.value.trim() : null) : agreed);
    });
    document.body.append(dialog);
    dialog.showModal();
    (field ?? no).focus();
  });
}
