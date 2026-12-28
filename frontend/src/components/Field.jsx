// ช่องกรอกที่บอกว่าขาดอะไร (กรอบแดง + ข้อความแดง) และช่องรหัสผ่านที่มีปุ่มลูกตา
import { useId, useState } from 'react';
import { useLang } from '../i18n.jsx';
import { EyeIcon, EyeOffIcon } from './icons.jsx';

function PasswordInput(props) {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  const label = show ? t('ซ่อนรหัสผ่าน', 'Hide password') : t('แสดงรหัสผ่าน', 'Show password');
  return (
    <span className="password">
      <input {...props} type={show ? 'text' : 'password'} autoCapitalize="none" spellCheck="false" />
      <button type="button" className="eye" aria-label={label} title={label} aria-pressed={show} onClick={() => setShow(!show)}>
        {show ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </span>
  );
}

export default function Field({ label, error, hint, type, required, ...input }) {
  const id = useId();
  const Input = type === 'password' ? PasswordInput : 'input';
  return (
    <div className={error ? 'field invalid' : 'field'}>
      <label htmlFor={id}>{label}{required && <i className="req" aria-hidden="true">*</i>}</label>
      <Input id={id} type={type} aria-required={required} aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined} {...input} />
      {error ? <small id={`${id}-note`} className="field-error">⚠ {error}</small>
        : hint && <small id={`${id}-note`} className="muted">{hint}</small>}
    </div>
  );
}

export function FormAlert({ children }) {
  return children ? <p className="form-alert" role="alert">⚠ {children}</p> : null;
}
