// บัญชีสมาชิก: สมัคร/เข้าสู่ระบบ ข้อมูลจัดส่ง รหัสผ่าน และประวัติคำสั่งซื้อ
import { useEffect, useState } from 'react';
import OrderCard from '../../components/OrderCard.jsx';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';

const values = (e) => Object.fromEntries(new FormData(e.target));

function SignIn({ setMe, toast }) {
  const { t } = useLang();
  const [joining, setJoining] = useState(false);

  async function submit(e) {
    e.preventDefault();
    try {
      const { customer } = await api(`/api/account/${joining ? 'register' : 'login'}`, values(e));
      setMe(customer);
    } catch (err) {
      toast(err.message);
    }
  }

  return (
    <form className="form login" onSubmit={submit} key={joining ? 'join' : 'login'}>
      <h2>{joining ? t('สมัครสมาชิก', 'Create an account') : t('เข้าสู่ระบบสมาชิก', 'Member sign in')}</h2>
      {joining && <input name="name" placeholder={t('ชื่อ-นามสกุล', 'Full name')} required maxLength="100" />}
      <input name="phone" placeholder={t('เบอร์โทร', 'Phone number')} required pattern="0\d{8,9}" autoComplete="username" />
      <input name="password" type="password" required minLength={joining ? 8 : undefined} maxLength="100"
        autoComplete={joining ? 'new-password' : 'current-password'}
        placeholder={joining ? t('ตั้งรหัสผ่าน (8 ตัวขึ้นไป)', 'Choose a password (8+ characters)') : t('รหัสผ่าน', 'Password')} />
      {joining && <textarea name="address" placeholder={t('ที่อยู่จัดส่ง (ใส่ภายหลังได้)', 'Delivery address (optional)')} maxLength="500" />}
      <button>{joining ? t('สมัครสมาชิก', 'Sign up') : t('เข้าสู่ระบบ', 'Sign in')}</button>
      <button type="button" className="secondary" onClick={() => setJoining(!joining)}>
        {joining ? t('มีบัญชีแล้ว', 'I already have an account') : t('ยังไม่เป็นสมาชิก? สมัครเลย', 'New here? Create an account')}
      </button>
    </form>
  );
}

function Member({ me, setMe, toast }) {
  const { t } = useLang();
  const [orders, setOrders] = useState(null);
  useEffect(() => {
    api('/api/account/orders').then(setOrders).catch((e) => (e.status === 401 ? setMe(null) : toast(e.message)));
  }, [setMe, toast]);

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
        <h2>{t(`สวัสดี ${me.name}`, `Hello, ${me.name}`)}</h2>
        <button className="secondary" onClick={logout}>{t('ออกจากระบบ', 'Sign out')}</button>
      </div>
      <div className="columns">
        <form className="panel form" onSubmit={saveProfile}>
          <h3>{t('ข้อมูลจัดส่ง', 'Delivery details')}</h3>
          <small className="muted">{t('เบอร์โทร', 'Phone')}: {me.phone}</small>
          <input name="name" defaultValue={me.name} required maxLength="100" />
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
      {orders?.length === 0 && <p className="muted">{t('ยังไม่มีคำสั่งซื้อ', 'No orders yet')}</p>}
      {orders?.map((o) => <OrderCard key={o.code} order={o} phone={o.phone} />)}
    </>
  );
}

export default function Account({ me, setMe, toast }) {
  if (me === undefined) return null;
  return me ? <Member me={me} setMe={setMe} toast={toast} /> : <SignIn setMe={setMe} toast={toast} />;
}
