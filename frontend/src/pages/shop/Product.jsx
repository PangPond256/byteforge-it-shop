import GameCheck from '../../components/GameCheck.jsx';
import { Heart } from '../../components/Heart.jsx';
import { Rating } from '../../components/Rating.jsx';
import Reviews from '../../components/Reviews.jsx';
import { notebookPower } from '../../../../shared/performance.js';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLang } from '../../i18n.jsx';
import { CATEGORIES } from '../../../../shared/catalog.js';
import { PART_HELP, companions } from '../../../../shared/pcBuilder.js';
import { Price, ProductCard, Stock, Thumb } from '../../components/product.jsx';
import { remember } from '../../hooks/useRecent.js';
import { useShipping } from '../../hooks/useShipping.js';
import { baht } from '../../lib/format.js';
import { specRows } from '../../lib/specs.js';

export default function Product(props) {
  const { id } = useParams();
  // key = เปลี่ยนสินค้าแล้วรีเซ็ตรูปและจำนวนที่เลือกไว้
  return <Detail key={id} id={Number(id)} {...props} />;
}

function Detail({ id, products, add, compare, askAI }) {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const [picked, setPicked] = useState(null);
  const [qty, setQty] = useState(1);
  const shipping = useShipping();
  const p = products.find((x) => x.id === id);
  const found = Boolean(p);
  useEffect(() => { if (found) remember(id); }, [id, found]);
  if (!p) return <p>{t('ไม่พบสินค้า', 'Product not found')} <Link to="/">{t('กลับหน้าแรก', 'Back to home')}</Link></p>;

  const image = p.images.includes(picked) ? picked : p.images[0];
  const specs = specRows(p, lang, t);
  const description = (lang === 'en' && p.description_en) || p.description;
  const max = Math.min(p.stock, 99);
  const matching = companions(p, products);
  const similar = products
    .filter((x) => x.category === p.category && x.id !== p.id && x.stock > 0)
    .sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price))
    .slice(0, 4);

  const buyNow = () => {
    add([p.id], qty);
    navigate('/cart');
  };

  return (
    <>
      <p className="crumbs">
        <Link to="/">{t('หน้าแรก', 'Home')}</Link> / <Link to={`/products?category=${p.category}`}>{t(CATEGORIES[p.category])}</Link> / <span className="muted">{p.name}</span>
      </p>
      <div className="product">
        <div>
          {image ? <img className="hero-image" src={`/api/images/${image}`} alt={p.name} /> : <Thumb product={p} />}
          {p.credits?.[image] && (
            <p className="credit">
              {t('สีและรายละเอียดอาจต่างจากของจริงเล็กน้อย', 'Actual colour and details may differ slightly')} ·{' '}
              <a href={p.credits[image].url} target="_blank" rel="noreferrer">{p.credits[image].by}</a>
            </p>
          )}
          {p.images.length > 1 && (
            <div className="gallery">
              {p.images.map((i, n) => (
                <button key={i} className={i === image ? 'on' : ''} onClick={() => setPicked(i)}
                  aria-label={t(`รูปที่ ${n + 1}`, `Image ${n + 1}`)}>
                  <img src={`/api/images/${i}`} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <small className="muted">{p.brand} · {p.sku}</small>
          <h2>{p.name}</h2>
          <Rating value={p.rating} count={p.reviews} />
          <Stock stock={p.stock} />
          <Price product={p} big />
          {PART_HELP[p.category] && <p className="hint">{t(PART_HELP[p.category])}</p>}
          <div className="buy">
            {p.stock > 0 && (
              <span className="qty">
                <button className="secondary" aria-label={t('ลดจำนวน', 'Decrease')} disabled={qty <= 1} onClick={() => setQty(qty - 1)}>−</button>
                <b>{qty}</b>
                <button className="secondary" aria-label={t('เพิ่มจำนวน', 'Increase')} disabled={qty >= max} onClick={() => setQty(qty + 1)}>+</button>
              </span>
            )}
            <button disabled={!p.stock} onClick={() => add([p.id], qty)}>{t('หยิบใส่ตะกร้า', 'Add to cart')}</button>
            <button className="dark" disabled={!p.stock} onClick={buyNow}>{t('ซื้อเลย', 'Buy now')}</button>
          </div>
          <div className="buy">
            <button className="secondary" aria-pressed={compare.has(p.id)} onClick={() => compare.toggle(p)}>
              {compare.has(p.id) ? t('✓ เลือกเปรียบเทียบแล้ว', '✓ In compare list') : t('⇄ เปรียบเทียบ', '⇄ Compare')}
            </button>
            <Heart product={p} label />
            <button className="secondary" onClick={() => askAI(t(`ช่วยอธิบาย ${p.name} (${p.sku}) ว่าเหมาะกับใคร`, `Who is the ${p.name} (${p.sku}) good for?`))}>
              {t('💬 ถาม AI เกี่ยวกับรุ่นนี้', '💬 Ask AI about this')}
            </button>
          </div>
          <ul className="assurance">
            {p.warranty_months > 0 && <li>🛡 {t(`ประกัน ${p.warranty_months} เดือน แจ้งเคลมออนไลน์ได้`, `${p.warranty_months}-month warranty with online claims`)}</li>}
            {shipping && <li>🚚 {shipping.fee
              ? t(`ค่าส่ง ${baht(shipping.fee)}${shipping.freeOver ? ` ส่งฟรีเมื่อซื้อครบ ${baht(shipping.freeOver)}` : ''}`,
                `Delivery ${baht(shipping.fee)}${shipping.freeOver ? `, free from ${baht(shipping.freeOver)}` : ''}`)
              : t('ส่งฟรี', 'Free delivery')}{shipping.pickup && t(' หรือรับที่ร้านได้', ' or pick up in store')}</li>}
            <li>🔒 {t('จ่ายแบบโอน: ร้านพักเงินไว้จนคุณกดยืนยันรับของ', 'Bank transfer: held until you confirm receipt')}</li>
            <li>💵 {t('เลือกเก็บเงินปลายทางได้', 'Cash on delivery available')}</li>
            <li>📦 {t('เช็กสถานะคำสั่งซื้อได้ ไม่ต้องสมัครสมาชิก', 'Track your order, no account needed')}</li>
          </ul>
        </div>
      </div>

      {p.stock > 0 && (
        <div className="buy-bar">
          <Price product={p} />
          <button onClick={() => add([p.id], qty)}>{t('หยิบใส่ตะกร้า', 'Add to cart')}</button>
          <button className="dark" onClick={buyNow}>{t('ซื้อเลย', 'Buy now')}</button>
        </div>
      )}

      {(description || specs.length > 0) && (
        <section className="panel details">
          {description && <><h3>{t('รายละเอียดสินค้า', 'Description')}</h3><p className="description">{description}</p></>}
          {specs.length > 0 && (
            <>
              <h3>{t('สเปค', 'Specifications')}</h3>
              <table><tbody>{specs.map(([k, v], i) => <tr key={i}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>
            </>
          )}
        </section>
      )}

      {p.category === 'notebook' && <GameCheck power={notebookPower(p)} />}

      <Reviews productId={p.id} rating={p.rating} count={p.reviews} />

      {matching.map((group) => (
        <section key={group.category}>
          <h3>{t(`${CATEGORIES[group.category].th}ที่ใช้คู่กับรุ่นนี้ได้`, `Compatible: ${CATEGORIES[group.category].en}`)}</h3>
          <div className="grid">{group.items.slice(0, 4).map((x) => <ProductCard key={x.id} product={x} add={add} compare={compare} />)}</div>
        </section>
      ))}
      {similar.length > 0 && (
        <section>
          <h3>{t('รุ่นใกล้เคียง', 'Similar products')}</h3>
          <div className="grid">{similar.map((x) => <ProductCard key={x.id} product={x} add={add} compare={compare} />)}</div>
        </section>
      )}
    </>
  );
}
