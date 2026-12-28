// ตั้งค่าจัดส่งและระยะประกัน
import { useState } from 'react';
import { useData } from '../../hooks/useData.js';
import { useLang } from '../../i18n.jsx';
import { api } from '../../lib/api.js';
import { CATEGORIES } from '../../../../shared/catalog.js';
import { ask } from '../../components/dialog.js';

export default function Service({ handle, toast }) {
  const { t } = useLang();
  const [shipping, reload] = useData('/api/admin/shipping', handle);
  const [busy, setBusy] = useState(false);
  const [alert] = useData('/api/admin/stock-alert', handle);
  const [shop] = useData('/api/admin/shop-info', handle);

  async function run(fn) {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      handle(err);
    }
    setBusy(false);
  }

  function saveShipping(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.pickup = e.target.pickup.checked;
    run(async () => {
      await api('/api/admin/shipping', data, 'PUT');
      await reload();
      toast(t('บันทึกแล้ว', 'Saved'));
    });
  }

  async function saveWarranty(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const name = t(CATEGORIES[data.category]);
    if (!await ask({ title: t(`ตั้งประกัน ${data.months} เดือน ให้สินค้าหมวด ${name} ทุกรุ่น?`, `Set a ${data.months}-month warranty on every product in ${name}?`) })) return;
    run(async () => {
      const { updated } = await api('/api/admin/warranty', data);
      toast(t(`ตั้งแล้ว ${updated} รุ่น`, `Updated ${updated} products`));
    });
  }

  function saveAlert(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    run(async () => {
      await api('/api/admin/stock-alert', data, 'PUT');
      toast(t('บันทึกแล้ว', 'Saved'));
    });
  }

  function saveShop(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    run(async () => {
      await api('/api/admin/shop-info', data, 'PUT');
      toast(t('บันทึกแล้ว', 'Saved'));
    });
  }

  if (!shipping || !alert || !shop) return null;
  return (
    <div className="columns">
      <form className="panel form" onSubmit={saveShipping}>
        <h3>{t('ค่าจัดส่ง', 'Shipping')}</h3>
        <label>{t('ค่าส่งต่อคำสั่งซื้อ (บาท, 0 = ส่งฟรี)', 'Fee per order (baht, 0 = free)')}
          <input name="fee" type="number" min="0" required defaultValue={shipping.fee} />
        </label>
        <label>{t('ส่งฟรีเมื่อซื้อครบ (บาท, 0 = ไม่มี)', 'Free delivery from (baht, 0 = never)')}
          <input name="freeOver" type="number" min="0" defaultValue={shipping.freeOver} />
        </label>
        <label className="check">
          <input name="pickup" type="checkbox" defaultChecked={shipping.pickup} /> {t('ให้ลูกค้ามารับที่ร้านได้', 'Allow store pickup')}
        </label>
        <label>{t('ที่อยู่และเวลาทำการของจุดรับสินค้า', 'Pickup address and opening hours')}
          <textarea name="pickupAddress" maxLength="500" defaultValue={shipping.pickupAddress} />
        </label>
        <button disabled={busy}>{t('บันทึก', 'Save')}</button>
      </form>
      <form className="panel form" onSubmit={saveShop}>
        <h3>{t('ข้อมูลร้านบนใบเสร็จ', 'Shop details on receipts')}</h3>
        <label>{t('ชื่อร้านหรือชื่อผู้ขาย', 'Shop or seller name')}
          <input name="name" required maxLength="100" defaultValue={shop.name} />
        </label>
        <label>{t('ที่อยู่', 'Address')}
          <textarea name="address" maxLength="500" defaultValue={shop.address} />
        </label>
        <label>{t('เบอร์โทร', 'Phone number')}
          <input name="phone" type="tel" maxLength="30" defaultValue={shop.phone} />
        </label>
        <label>{t('เลขประจำตัวผู้เสียภาษี 13 หลัก (ถ้ามี)', '13-digit tax ID (optional)')}
          <input name="taxId" inputMode="numeric" pattern="\d{13}" maxLength="13" defaultValue={shop.taxId} />
        </label>
        <button disabled={busy}>{t('บันทึก', 'Save')}</button>
        <small className="muted">{t('ใบเสร็จใช้ข้อมูลล่าสุดตอนเปิดดู และไม่ใช่ใบกำกับภาษี', 'Receipts show the current details and are not tax invoices.')}</small>
      </form>
      <form className="panel form" onSubmit={saveWarranty}>
        <h3>{t('ตั้งประกันทั้งหมวด', 'Warranty for a whole category')}</h3>
        <select name="category">{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select>
        <label>{t('ระยะประกัน (เดือน, 0 = ไม่ระบุ)', 'Warranty (months, 0 = none stated)')}
          <input name="months" type="number" min="0" max="120" required />
        </label>
        <button disabled={busy}>{t('ใช้กับทั้งหมวด', 'Apply')}</button>
        <small className="muted">{t('ตั้งรายรุ่นได้ที่หน้าแก้ไขสินค้า คำสั่งซื้อที่บันทึกระยะประกันไว้แล้วจะไม่เปลี่ยน', 'Per-product values are on the product form. Orders that already recorded a warranty keep it.')}</small>
      </form>
      <form className="panel form" onSubmit={saveAlert}>
        <h3>{t('เตือนสต็อกใกล้หมด', 'Low stock alert')}</h3>
        <label>{t('เตือนเมื่อเหลือไม่เกิน (ชิ้น, 0 = เฉพาะของหมด)', 'Alert when this many or fewer are left (0 = sold out only)')}
          <input name="level" type="number" min="0" max="100" required defaultValue={alert.level} />
        </label>
        <button disabled={busy}>{t('บันทึก', 'Save')}</button>
        <small className="muted">{t('ตัวเลขแดงบนเมนูสินค้านับเฉพาะของหมด ส่วนของใกล้หมดดูที่หน้าภาพรวม', 'The red number on the Products menu counts sold out items only; low stock is listed on the Overview.')}</small>
      </form>
    </div>
  );
}
