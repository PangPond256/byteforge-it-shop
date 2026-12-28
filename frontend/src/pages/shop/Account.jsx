// บัญชีสมาชิก: สมัคร/เข้าสู่ระบบ ข้อมูลจัดส่ง รหัสผ่าน และประวัติคำสั่งซื้อ
import { useState } from 'react';
import MyOrders from '../../components/MyOrders.jsx';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';

const values = (e) => Object.fromEntries(new FormData(e.target));

// ลืมรหัส: ส่งคำขอให้ร้าน ร้านยืนยันตัวตนแล้วออกรหัสชั่วคราวให้
function Forgot({ back, toast }) {
  const { t } = useLang();
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    try {
      await api('/api/account/forgot', values(e));
      setSent(true);
    } catch (err) {
      toast(err.message);
    }
  }

  return (
    <form className="form login" onSubmit={submit}>
      <h2>{t('ลืมรหัสผ่าน', 'Forgot password')}</h2>
      {sent ? (
        <p className="success">{t('ส่งคำขอแล้ว ถ้ามีบัญชีนี้ ร้านจะติดต่อกลับที่เบอร์ในบัญชีเพื่อยืนยันตัวตนและแจ้งรหัสผ่านชั่วคราว ถ้าบัญชีของคุณไม่ได้ใส่เบอร์ไว้ กรุณาติดต่อร้านพร้อมเลขคำสั่งซื้อ',
          'Request sent. If the account exists, the shop will call the phone number on it to verify you and give you a temporary password. If your account has no phone number, contact the shop with an order number.')}</p>
      ) : (
        <>
          <p className="muted">{t('กรอกชื่อผู้ใช้ แล้วร้านจะตรวจสอบว่าเป็นคุณก่อนออกรหัสผ่านชั่วคราวให้', 'Enter your username. The shop checks it is you before giving you a temporary password.')}</p>
          <label>{t('ชื่อผู้ใช้', 'Username')}
            <input name="username" required maxLength="30" autoComplete="username" autoCapitalize="none" spellCheck="false" />
          </label>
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

  async function submit(e) {
    e.preventDefault();
    const { password, confirm } = values(e);
    if (password !== confirm) return toast(t('รหัสผ่านสองช่องไม่ตรงกัน', 'The passwords do not match'));
    try {
      await api('/api/account/password', { password });
      setMe((await api('/api/account/me')).customer);
      toast(t('ตั้งรหัสผ่านใหม่แล้ว', 'New password saved'));
    } catch (err) {
      if (err.status === 401) setMe(null);
      else toast(err.message);
    }
  }

  const logout = async () => {
    await api('/api/account/logout', {}).catch(() => {});
    setMe(null);
  };

  return (
    <form className="form login" onSubmit={submit}>
      <h2>{t('ตั้งรหัสผ่านใหม่', 'Set a new password')}</h2>
      <p className="hint">{t('คุณเข้าสู่ระบบด้วยรหัสชั่วคราว กรุณาตั้งรหัสของคุณเองก่อนใช้งานต่อ', 'You signed in with a temporary password. Choose your own to continue.')}</p>
      <label>{t('รหัสผ่านใหม่', 'New password')}
        <input name="password" type="password" required minLength="8" maxLength="100" autoComplete="new-password" />
        <small className="muted">{t('8 ตัวขึ้นไป', '8 characters or more')}</small>
      </label>
      <label>{t('ยืนยันรหัสผ่านใหม่', 'Confirm new password')}
        <input name="confirm" type="password" required maxLength="100" autoComplete="new-password" />
      </label>
      <button>{t('บันทึกรหัสผ่าน', 'Save password')}</button>
      <button type="button" className="secondary" onClick={logout}>{t('ออกจากระบบ', 'Sign out')}</button>
    </form>
  );
}

function SignIn({ setMe, toast }) {
  const { t } = useLang();
  const [joining, setJoining] = useState(false);
  const [forgot, setForgot] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const data = values(e);
    if (joining && data.password !== data.confirm) return toast(t('รหัสผ่านสองช่องไม่ตรงกัน', 'The passwords do not match'));
    delete data.confirm;
    try {
      const { customer } = await api(`/api/account/${joining ? 'register' : 'login'}`, data);
      setMe(customer);
    } catch (err) {
      toast(err.message);
    }
  }

  if (forgot) return <Forgot back={() => setForgot(false)} toast={toast} />;

  return (
    <form className="form login" onSubmit={submit} key={joining ? 'join' : 'login'}>
      <h2>{joining ? t('สมัครสมาชิก', 'Create an account') : t('เข้าสู่ระบบสมาชิก', 'Member sign in')}</h2>
      <label>{t('ชื่อผู้ใช้', 'Username')}
        <input name="username" required maxLength="30" autoComplete="username" autoCapitalize="none" spellCheck="false"
          pattern={joining ? '[A-Za-z][A-Za-z0-9_.]{3,29}' : undefined}
          title={joining ? t('4-30 ตัว ใช้ a-z 0-9 _ . ขึ้นต้นด้วยตัวอักษร', '4-30 characters: a-z, 0-9, _ . starting with a letter') : undefined} />
        {joining && <small className="muted">{t('ภาษาอังกฤษ 4 ตัวขึ้นไป เช่น somchai01', 'At least 4 characters, e.g. somchai01')}</small>}
      </label>
      <label>{t('รหัสผ่าน', 'Password')}
        <input name="password" type="password" required minLength={joining ? 8 : undefined} maxLength="100"
          autoComplete={joining ? 'new-password' : 'current-password'} />
        {joining && <small className="muted">{t('8 ตัวขึ้นไป', '8 characters or more')}</small>}
      </label>
      {joining && (
        <label>{t('ยืนยันรหัสผ่าน', 'Confirm password')}
          <input name="confirm" type="password" required maxLength="100" autoComplete="new-password" />
        </label>
      )}
      <button>{joining ? t('สมัครสมาชิก', 'Sign up') : t('เข้าสู่ระบบ', 'Sign in')}</button>
      <button type="button" className="secondary" onClick={() => setJoining(!joining)}>
        {joining ? t('มีบัญชีแล้ว', 'I already have an account') : t('ยังไม่เป็นสมาชิก? สมัครเลย', 'New here? Create an account')}
      </button>
      {!joining && <button type="button" className="text-link" onClick={() => setForgot(true)}>{t('ลืมรหัสผ่าน?', 'Forgot password?')}</button>}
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

  function changePassword(e) {
    e.preventDefault();
    const form = e.target;
    const data = values(e);
    run(async () => {
      await api('/api/account/password', data);
      form.reset();
    }, t('เปลี่ยนรหัสผ่านแล้ว', 'Password changed'));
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
        <form className="panel form" onSubmit={changePassword}>
          <h3>{t('เปลี่ยนรหัสผ่าน', 'Change password')}</h3>
          <input name="current" type="password" required autoComplete="current-password" placeholder={t('รหัสผ่านเดิม', 'Current password')} />
          <input name="password" type="password" required minLength="8" maxLength="100" autoComplete="new-password" placeholder={t('รหัสผ่านใหม่ (8 ตัวขึ้นไป)', 'New password (8+ characters)')} />
          <button>{t('เปลี่ยนรหัสผ่าน', 'Change password')}</button>
        </form>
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
