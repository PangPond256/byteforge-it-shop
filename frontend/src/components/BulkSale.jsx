// ลดราคาทั้งหมวดหรือทั้งร้านในครั้งเดียว และยกเลิกได้
import { useLang } from '../i18n.jsx';
import { api } from '../lib/api.js';
import { CATEGORIES } from '../../../shared/catalog.js';
import { ask } from './dialog.js';

export default function BulkSale({ handle, toast }) {
  const { t } = useLang();

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    const category = form.category.value;
    const percent = e.nativeEvent.submitter.value === 'clear' ? 0 : Number(form.percent.value);
    const name = category === 'all' ? t('ทั้งร้าน', 'the whole shop') : t(CATEGORIES[category]);
    const question = percent
      ? t(`ลดราคา ${name} ${percent}%? ราคาลดเดิมของสินค้ากลุ่มนี้จะถูกเขียนทับ`, `Take ${percent}% off ${name}? Existing sale prices in it are replaced.`)
      : t(`ยกเลิกราคาลดของ ${name} ทั้งหมด?`, `Remove every sale price in ${name}?`);
    if (!await ask({ title: question })) return;
    try {
      const { updated } = await api('/api/admin/sale', { category, percent });
      toast(t(`เปลี่ยนราคาแล้ว ${updated} รุ่น`, `Updated ${updated} products`));
    } catch (err) {
      handle(err);
    }
  }

  return (
    <form className="panel coupon-form" onSubmit={submit}>
      <h3>🏷️ {t('โปรโมชันร้าน: ลดราคาทั้งหมวด', 'Shop promotion: discount a category')}</h3>
      <label>{t('หมวด', 'Category')}
        <select name="category">
          <option value="all">{t('ทั้งร้าน', 'Whole shop')}</option>
          {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
        </select>
      </label>
      <label>{t('ลดกี่ %', 'Percent off')}<input name="percent" type="number" min="1" max="90" required /></label>
      <button>{t('ลดราคา', 'Apply sale')}</button>
      <button className="secondary" value="clear" formNoValidate>{t('ยกเลิกราคาลด', 'Remove sale')}</button>
      <small className="muted">{t('หน้าร้านแสดงราคาเดิมขีดฆ่าและเปอร์เซ็นต์ทันที ราคาปัดลงเป็นหลักสิบ คูปองใช้ลดเพิ่มจากราคานี้ได้ ตั้งรายรุ่นที่หน้าแก้ไขสินค้า', 'The shop shows the old price struck through at once. Prices round down to tens, and coupons apply on top. Single products are set on the product form.')}</small>
    </form>
  );
}
