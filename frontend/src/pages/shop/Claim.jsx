// แจ้งเคลมประกัน: สมาชิกเห็นสินค้าของตัวเองทันที ผู้ที่ไม่ได้เข้าสู่ระบบค้นด้วยเลขคำสั่งซื้อและเบอร์โทร
import { Link, useLocation } from 'react-router-dom';
import ClaimCard, { hasWarranty } from '../../components/ClaimCard.jsx';
import MyOrders from '../../components/MyOrders.jsx';
import OrderLookup from '../../components/OrderLookup.jsx';
import { useLang } from '../../i18n.jsx';

export default function Claim({ me, setMe }) {
  const { t } = useLang();
  const { state } = useLocation(); // { code, phone } เมื่อกดมาจากหน้าติดตาม
  const find = t('ตรวจสอบประกัน', 'Check warranty');
  const how = [
    [t('เลือกสินค้าที่เสีย', 'Pick the faulty item'), t('ดูวันประกันที่เหลือของแต่ละชิ้น', 'See how much warranty each item has left')],
    [t('บอกอาการ แนบรูป', 'Describe it, add photos'), t('แนบได้ไม่เกิน 3 รูป', 'Up to 3 photos')],
    [t('ติดตามงานเคลม', 'Follow the claim'), t('สถานะและข้อความจากร้านอัปเดตที่หน้านี้', 'Status and shop notes appear here')],
  ];
  return (
    <div className="claim-page">
      <header className="claim-hero">
        <span aria-hidden="true">🛡</span>
        <div>
          <h2>{t('แจ้งเคลมประกัน', 'Warranty claim')}</h2>
          <p>{t('สินค้าเสียในประกัน แจ้งออนไลน์ได้ ไม่ต้องหาใบเสร็จ', 'Faulty item under warranty? Report it online, no receipt needed')}</p>
        </div>
        <Link to="/track">{t('จะดูว่าของถึงไหน? ไปหน้าติดตามคำสั่งซื้อ', 'Looking for your parcel? Track your order')} →</Link>
      </header>
      <ol className="claim-how">
        {how.map(([title, text], i) => (
          <li key={title}><span>{i + 1}</span><b>{title}</b><small>{text}</small></li>
        ))}
      </ol>
      {me && (
        <>
          <MyOrders setMe={setMe} Card={ClaimCard} filter={hasWarranty}
            empty={t('ยังไม่มีสินค้าที่มีประกันในบัญชีนี้', 'No items under warranty on this account')} />
          <details className="lookup" open={Boolean(state)}>
            <summary>{t('สินค้าที่สั่งโดยไม่ได้เข้าสู่ระบบ', 'Items ordered without signing in')}</summary>
            <OrderLookup initial={state} Card={ClaimCard} button={find} />
          </details>
        </>
      )}
      {me === null && (
        <>
          <p className="hint"><Link to="/account">{t('เข้าสู่ระบบ', 'Sign in')}</Link> {t('เพื่อเห็นประกันของสินค้าทุกชิ้นโดยไม่ต้องกรอกเลข', 'to see warranties for everything you bought')}</p>
          <OrderLookup initial={state} Card={ClaimCard} button={find} />
        </>
      )}
    </div>
  );
}
