// บัญชีสมาชิก: สมัคร/เข้าสู่ระบบ ข้อมูลจัดส่ง รหัสผ่าน และประวัติคำสั่งซื้อ
import { useState } from 'react';
import Field, { FormAlert } from '../../components/Field.jsx';
import MyOrders from '../../components/MyOrders.jsx';
import { useFields } from '../../hooks/useFields.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';

const values = (e) => Object.fromEntries(new FormData(e.target));

// คำเตือนของแต่ละช่อง คืน '' เมื่อถูกต้อง
const rulesFor = (t) => ({
  username: (v) => (v.trim() ? '' : t('กรุณากรอกชื่อผู้ใช้', 'Enter your username')),
  newUsername: (v) => (!v.trim() ? t('กรุณากรอกชื่อผู้ใช้', 'Enter a username')
    : /^[A-Za-z][A-Za-z0-9_.]{3,29}$/.test(v.trim()) ? ''
      : t('ต้องมี 4-30 ตัว ใช้ a-z 0-9 _ . และขึ้นต้นด้วยตัวอักษร', '4-30 characters (a-z, 0-9, _ .), starting with a letter')),
  password: (v) => (v ? '' : t('กรุณากรอกรหัสผ่าน', 'Enter your password')),
  newPassword: (v) => (!v ? t('กรุณาตั้งรหัสผ่าน', 'Choose a password')
    : v.length >= 8 ? '' : t(`รหัสผ่านสั้นไป ขาดอีก ${8 - v.length} ตัว`, `Too short: ${8 - v.length} more characters needed`)),
  confirm: (v, all) => (!v ? t('กรุณากรอกรหัสผ่านอีกครั้ง', 'Type the password again')
    : v === all.password ? '' : t('รหัสผ่านสองช่องไม่ตรงกัน', 'The passwords do not match')),
});

const summary = (t, form) => form.failure || (form.missing
  ? t(`ยังกรอกไม่ครบหรือไม่ถูกต้อง ${form.missing} ช่อง กรุณาดูช่องสีแดง`, `${form.missing} field(s) need attention, marked in red`)
  : '');

// ลืมรหัส: ส่งคำขอให้ร้าน ร้านยืนยันตัวตนแล้วออกรหัสชั่วคราวให้
function Forgot({ back }) {
  const { t } = useLang();
  const [sent, setSent] = useState(false);
  const form = useFields({ username: rulesFor(t).username });

  async function submit(e) {
    const data = form.submit(e);
    if (!data) return;
    try {
      await api('/api/account/forgot', data);
      setSent(true);
    } catch (err) {
      form.fail(err.message);
    }
  }

  return (
    <form className="form auth" noValidate onSubmit={submit} onInput={form.input}>
      <h2>{t('ลืมรหัสผ่าน', 'Forgot password')}</h2>
      {sent ? (
        <p className="success">{t('ส่งคำขอแล้ว ถ้ามีบัญชีนี้ ร้านจะติดต่อกลับที่เบอร์ในบัญชีเพื่อยืนยันตัวตนและแจ้งรหัสผ่านชั่วคราว ถ้าบัญชีของคุณไม่ได้ใส่เบอร์ไว้ กรุณาติดต่อร้านพร้อมเลขคำสั่งซื้อ',
          'Request sent. If the account exists, the shop will call the phone number on it to verify you and give you a temporary password. If your account has no phone number, contact the shop with an order number.')}</p>
      ) : (
        <>
          <p className="muted">{t('กรอกชื่อผู้ใช้ แล้วร้านจะตรวจสอบว่าเป็นคุณก่อนออกรหัสผ่านชั่วคราวให้', 'Enter your username. The shop checks it is you before giving you a temporary password.')}</p>
          <FormAlert>{summary(t, form)}</FormAlert>
          <Field label={t('ชื่อผู้ใช้', 'Username')} name="username" required error={form.errors.username}
            maxLength="30" autoComplete="username" autoCapitalize="none" spellCheck="false" />
          <button>{t('ส่งคำขอ', 'Send request')}</button>
        </>
      )}
      <button type="button" className="secondary" onClick={back}>{t('กลับไปเข้าสู่ระบบ', 'Back to sign in')}</button>
    </form>
  );
}

// เข้าด้วยรหัสชั่วคราว ต้องตั้งรหัสใหม่ก่อนใช้บัญชี
function NewPassword({ setMe, toast }) {
  const { t } = useLang();
  const { newPassword, confirm } = rulesFor(t);
  const form = useFields({ password: newPassword, confirm });

  async function submit(e) {
    const data = form.submit(e);
    if (!data) return;
    try {
      await api('/api/account/password', { password: data.password });
      setMe((await api('/api/account/me')).customer);
      toast(t('ตั้งรหัสผ่านใหม่แล้ว', 'New password saved'));
    } catch (err) {
      if (err.status === 401) setMe(null);
      else form.fail(err.message);
    }
  }

  const logout = async () => {
    await api('/api/account/logout', {}).catch(() => {});
    setMe(null);
  };

  return (
    <form className="form auth" noValidate onSubmit={submit} onInput={form.input}>
      <h2>{t('ตั้งรหัสผ่านใหม่', 'Set a new password')}</h2>
      <p className="hint">{t('คุณเข้าสู่ระบบด้วยรหัสชั่วคราว กรุณาตั้งรหัสของคุณเองก่อนใช้งานต่อ', 'You signed in with a temporary password. Choose your own to continue.')}</p>
      <FormAlert>{summary(t, form)}</FormAlert>
      <Field label={t('รหัสผ่านใหม่', 'New password')} name="password" type="password" required error={form.errors.password}
        hint={t('8 ตัวขึ้นไป', '8 characters or more')} maxLength="100" autoComplete="new-password" />
      <Field label={t('ยืนยันรหัสผ่านใหม่', 'Confirm new password')} name="confirm" type="password" required error={form.errors.confirm}
        maxLength="100" autoComplete="new-password" />
      <button>{t('บันทึกรหัสผ่าน', 'Save password')}</button>
      <button type="button" className="secondary" onClick={logout}>{t('ออกจากระบบ', 'Sign out')}</button>
    </form>
  );
}

function SignInForm({ joining, onSwitch, onForgot, setMe, toast }) {
  const { t } = useLang();
  const rules = rulesFor(t);
  const form = useFields(joining
    ? { username: rules.newUsername, password: rules.newPassword, confirm: rules.confirm }
    : { username: rules.username, password: rules.password });

  async function submit(e) {
    const data = form.submit(e);
    if (!data) return;
    delete data.confirm;
    try {
      const { customer } = await api(`/api/account/${joining ? 'register' : 'login'}`, data);
      setMe(customer);
      toast(joining ? t('สมัครสมาชิกสำเร็จ', 'Your account is ready') : t('เข้าสู่ระบบแล้ว', 'Signed in'));
    } catch (err) {
      // สมัครแล้วชน 409 = ชื่อผู้ใช้ซ้ำ ชี้ที่ช่องนั้นเลย
      form.fail(err.message, joining && err.status === 409 ? 'username' : undefined);
    }
  }

  return (
    <form className="form auth" noValidate onSubmit={submit} onInput={form.input}>
      <h2>{joining ? t('สมัครสมาชิก', 'Create an account') : t('เข้าสู่ระบบสมาชิก', 'Member sign in')}</h2>
      <FormAlert>{summary(t, form)}</FormAlert>
      <Field label={t('ชื่อผู้ใช้', 'Username')} name="username" required error={form.errors.username}
        hint={joining ? t('ภาษาอังกฤษ 4 ตัวขึ้นไป เช่น somchai01', 'At least 4 characters, e.g. somchai01') : undefined}
        maxLength="30" autoComplete="username" autoCapitalize="none" spellCheck="false" />
      <Field label={t('รหัสผ่าน', 'Password')} name="password" type="password" required error={form.errors.password}
        hint={joining ? t('8 ตัวขึ้นไป', '8 characters or more') : undefined}
        maxLength="100" autoComplete={joining ? 'new-password' : 'current-password'} />
      {joining && (
        <Field label={t('ยืนยันรหัสผ่าน', 'Confirm password')} name="confirm" type="password" required error={form.errors.confirm}
          maxLength="100" autoComplete="new-password" />
      )}
      <button>{joining ? t('สมัครสมาชิก', 'Sign up') : t('เข้าสู่ระบบ', 'Sign in')}</button>
      <button type="button" className="secondary" onClick={onSwitch}>
        {joining ? t('มีบัญชีแล้ว', 'I already have an account') : t('ยังไม่เป็นสมาชิก? สมัครเลย', 'New here? Create an account')}
      </button>
      {!joining && <button type="button" className="text-link" onClick={onForgot}>{t('ลืมรหัสผ่าน?', 'Forgot password?')}</button>}
    </form>
  );
}

// ใช้ทั้งในหน้าสมาชิกและใน popup ที่ไอคอนสมาชิก
export function SignIn({ setMe, toast }) {
  const [joining, setJoining] = useState(false);
  const [forgot, setForgot] = useState(false);
  if (forgot) return <Forgot back={() => setForgot(false)} />;
  return <SignInForm key={joining ? 'join' : 'login'} joining={joining} onSwitch={() => setJoining(!joining)}
    onForgot={() => setForgot(true)} setMe={setMe} toast={toast} />;
}

function ChangePassword({ setMe, toast }) {
  const { t } = useLang();
  const rules = rulesFor(t);
  const form = useFields({
    current: (v) => (v ? '' : t('กรุณากรอกรหัสผ่านเดิม', 'Enter your current password')),
    password: rules.newPassword,
  });

  async function submit(e) {
    const element = e.target;
    const data = form.submit(e);
    if (!data) return;
    try {
      await api('/api/account/password', data);
      element.reset();
      form.reset();
      toast(t('เปลี่ยนรหัสผ่านแล้ว', 'Password changed'));
    } catch (err) {
      if (err.status === 401) setMe(null);
      else form.fail(err.message, err.status === 403 ? 'current' : undefined);
    }
  }

  return (
    <form className="panel form" noValidate onSubmit={submit} onInput={form.input}>
      <h3>{t('เปลี่ยนรหัสผ่าน', 'Change password')}</h3>
      <FormAlert>{summary(t, form)}</FormAlert>
      <Field label={t('รหัสผ่านเดิม', 'Current password')} name="current" type="password" required error={form.errors.current}
        autoComplete="current-password" />
      <Field label={t('รหัสผ่านใหม่', 'New password')} name="password" type="password" required error={form.errors.password}
        hint={t('8 ตัวขึ้นไป', '8 characters or more')} maxLength="100" autoComplete="new-password" />
      <button>{t('เปลี่ยนรหัสผ่าน', 'Change password')}</button>
    </form>
  );
}

function Member({ me, setMe, toast }) {
  const { t } = useLang();
  async function run(fn, done) {
    try {
      await fn();
      if (done) toast(done);
    } catch (err) {
      if (err.status === 401) setMe(null);
      else toast(err.message);
    }
  }

  function saveProfile(e) {
    e.preventDefault();
    const data = values(e);
    run(async () => setMe((await api('/api/account/profile', data, 'PUT')).customer), t('บันทึกแล้ว', 'Saved'));
  }

  const logout = () => run(async () => {
    await api('/api/account/logout', {});
    window.location.assign('/'); // ล้างสถานะหน้าเว็บ (รวมแชต) ทั้งหมด
  });

  return (
    <>
      <div className="section-head">
        <h2>{t(`สวัสดี ${me.name || me.username}`, `Hello, ${me.name || me.username}`)}</h2>
        <button className="secondary" onClick={logout}>{t('ออกจากระบบ', 'Sign out')}</button>
      </div>
      <div className="columns">
        <form className="panel form" onSubmit={saveProfile}>
          <h3>{t('ข้อมูลจัดส่ง', 'Delivery details')}</h3>
          {me.username && <small className="muted">{t('ชื่อผู้ใช้', 'Username')}: {me.username}</small>}
          <input name="name" defaultValue={me.name} required maxLength="100" autoComplete="name" placeholder={t('ชื่อ-นามสกุล', 'Full name')} />
          <input name="phone" type="tel" defaultValue={me.phone} required={!me.username} pattern="0\d{8,9}" autoComplete="tel" placeholder={t('เบอร์โทร', 'Phone number')} />
          <textarea name="address" defaultValue={me.address} rows="3" maxLength="500" placeholder={t('ที่อยู่จัดส่ง', 'Delivery address')} />
          <button>{t('บันทึก', 'Save')}</button>
        </form>
        <ChangePassword setMe={setMe} toast={toast} />
      </div>
      <h3>{t('ประวัติการสั่งซื้อ', 'Order history')}</h3>
      <MyOrders setMe={setMe} />
    </>
  );
}

export default function Account({ me, setMe, toast }) {
  if (me === undefined) return null;
  if (!me) return <SignIn setMe={setMe} toast={toast} />;
  if (me.mustChange) return <NewPassword setMe={setMe} toast={toast} />;
  return <Member me={me} setMe={setMe} toast={toast} />;
}
