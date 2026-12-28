// คำสั่งใส่ตะกร้าจากแชต: ตีความและเลือกสินค้าด้วยโค้ด จึงไม่ใส่ของผิดเพราะโมเดลเดา
import { BUILD_SLOTS, recommend } from '../../shared/pcBuilder.js';
import { buildRequest, mentionedCategories, namedProducts } from './intent.js';

const WANTS = /(หยิบ|เพิ่ม|ใส่|เอา|ขอ)[^\n]{0,60}(ตะกร้า|รถเข็น)|(ตะกร้า|รถเข็น)[^\n]{0,10}(หน่อย|ด้วย|เลย)|\badd\b[^\n]{0,80}\b(cart|basket)\b|\bput\b[^\n]{0,80}\b(cart|basket)\b/;
// อ้างถึงรายการที่เพิ่งคุยกันโดยไม่พูดคำว่าตะกร้า เช่น "เพิ่มตามนี้เลยครับ"
const FOLLOW_UP = /(หยิบ|เพิ่ม|ใส่|เอา)[^\n]{0,20}(ตามนี้|ชุดนี้|สเปคนี้|สเปกนี้|ทั้งหมดนี้)|\badd (these|them|this build|all of (these|them))\b/;
// ปฏิเสธ ถามวิธีใช้ หรือขอดูตะกร้า ไม่ใช่คำสั่งใส่
const NOT_A_COMMAND = /(ไม่ต้อง|ไม่เอา|อย่า|don'?t|do not)[^\n]{0,15}(ใส่|เพิ่ม|หยิบ|add|put)|ยังไง|อย่างไร|วิธี|ทำไม|how (do|can|to)|\bwhy\b|(ดู|เช็ค|เช็ก)[^\n]{0,10}ตะกร้า/;

const CHEAPEST = /ถูกสุด|ถูกที่สุด|cheapest/;
const PRICIEST = /แพงสุด|แพงที่สุด|แรงสุด|แรงที่สุด|most expensive|best\b/;
const ALL = /ตามนี้|สเปคนี้|สเปกนี้|these|them|ทั้งชุด|ชุดนี้|ทั้งหมด|ทุกชิ้น|ทุกตัว|this build|whole build|all of (them|these)|\ball\b/;
const SINGLE = /ตัวนี้|อันนี้|รุ่นนี้|this one/;

const quantityOf = (t) => Math.max(1, Number(
  /(\d{1,2})\s*(ชิ้น|อัน|ตัว|เครื่อง|pcs|pieces)/.exec(t)?.[1] ?? /\bx\s?(\d{1,2})\b/.exec(t)?.[1] ?? 1));

// คำในชื่อรุ่นที่มีตัวเลข เช่น "4060", "v5" ใช้แทนชื่อเต็มได้ถ้าตรงกับสินค้าเดียว
function byModelNumber(t, products) {
  const tokens = t.match(/[a-z0-9]+/g)?.filter((w) => /\d/.test(w) && w.length >= 2) ?? [];
  const found = tokens.map((token) => products.filter((p) =>
    p.name.toLowerCase().split(/[^a-z0-9]+/).includes(token))).filter((list) => list.length === 1);
  return [...new Set(found.map(([p]) => p))];
}

function pick(t, candidates) {
  const inStock = candidates.filter((p) => p.stock > 0).sort((a, b) => a.price - b.price);
  if (CHEAPEST.test(t)) return inStock[0];
  if (PRICIEST.test(t)) return inStock.at(-1);
  return inStock.length === 1 ? inStock[0] : undefined;
}

// คืน null = ไม่ใช่คำสั่งใส่ตะกร้า, { items, qty } = ใส่ได้, { ask } = ต้องถามว่าตัวไหน
export function resolveCart(products, message, lastCards = []) {
  const t = message.toLowerCase();
  if (!(WANTS.test(t) || FOLLOW_UP.test(t)) || NOT_A_COMMAND.test(t)) return null;
  const qty = quantityOf(t);

  const request = buildRequest(message);
  if (request) {
    const { parts } = recommend(products, request.use, request.budget);
    return parts ? { items: BUILD_SLOTS.map((c) => parts[c]).filter(Boolean), qty: 1 } : { ask: [] };
  }

  const categories = mentionedCategories(t);
  const inCategory = categories.length ? products.filter((p) => categories.includes(p.category)) : products;
  let named = namedProducts(t, products);
  if (!named.length) named = byModelNumber(t, inCategory);
  // หมวดที่ถูกเอ่ยถึงแต่ยังไม่มีชื่อรุ่น เช่น "การ์ดจอถูกสุดกับแรม DDR5"
  const unnamed = categories.filter((c) => !named.some((p) => p.category === c));
  if (named.length && !unnamed.length) return { items: named, qty };

  const previous = lastCards.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  if (unnamed.length) {
    const items = [...named];
    for (const category of unnamed) {
      const shown = previous.filter((p) => p.category === category);
      const all = products.filter((p) => p.category === category);
      const choice = pick(t, shown.length ? shown : all);
      if (!choice) return { ask: shown.length ? shown : all };
      items.push(choice);
    }
    return { items, qty };
  }

  // อ้างถึงของที่เพิ่งคุยกัน
  const isBuild = previous.length >= 3 && new Set(previous.map((p) => p.category)).size === previous.length;
  if (previous.length && (ALL.test(t) || (isBuild && !SINGLE.test(t) && !CHEAPEST.test(t) && !PRICIEST.test(t)))) {
    return { items: previous, qty };
  }
  const choice = pick(t, previous);
  return choice ? { items: [choice], qty } : { ask: previous };
}

// สินค้าที่ "ตามนี้" หมายถึง: รหัส SKU ในคำตอบล่าสุด หรือการ์ดใต้คำตอบ
export function referred(products, history) {
  const last = history.findLast((m) => m.role === 'assistant' && (m.cards.length || namedProducts(m.content, products).length));
  if (!last) return [];
  const said = namedProducts(last.content, products).map((p) => p.id);
  const cards = last.cards.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  // การ์ดที่เป็นชุดคอมที่ระบบจัดครบกว่าข้อความของโมเดล จึงใช้การ์ด
  const fullBuild = cards.length >= 5 && new Set(cards.map((p) => p.category)).size === cards.length &&
    said.every((id) => last.cards.includes(id));
  return fullBuild || !said.length ? last.cards : said;
}

// โมเดลใส่ตะกร้าเองไม่ได้ ถ้าคำตอบอ้างว่าใส่แล้ว ต้องแจ้งลูกค้าว่ายังไม่ได้ใส่
const CLAIMS_ADDED = /(เพิ่ม|ใส่|หยิบ)[^\n]{0,40}(ตะกร้า|คำสั่งซื้อ|รายการ)[^\n]{0,30}(แล้ว|เรียบร้อย|ดังนี้)|(ตะกร้า|คำสั่งซื้อ)[^\n]{0,30}เรียบร้อย|รับทราบ[^\n]{0,10}เพิ่ม|\b(i have|i've|has been|have been) added\b|\badded\b[^\n]{0,40}\bcart\b/i;
export const cartWarning = (reply, lang) => (!CLAIMS_ADDED.test(reply) ? '' : lang === 'en'
  ? '\n\nNote: nothing has been added to your cart yet. Type "add these to cart" or press +🛒 below.'
  : '\n\nหมายเหตุ: ยังไม่มีสินค้าถูกใส่ตะกร้า พิมพ์ว่า "เพิ่มตามนี้ลงตะกร้า" หรือกดปุ่ม +🛒 ด้านล่างครับ');

// ข้อความตอบกลับและรายการที่ให้หน้าเว็บใส่ตะกร้า
export function cartReply({ items, qty, ask }, lang) {
  const en = lang === 'en';
  if (ask) {
    const text = ask.length
      ? (en ? 'Which one should I add? Tell me the name, or "the cheapest".' : 'ให้ใส่ตัวไหนดีครับ บอกชื่อรุ่น หรือพิมพ์ว่า "ตัวถูกสุด" ได้เลย')
      : (en ? 'Which product should I add to the cart? Please tell me its name.' : 'ต้องการให้ใส่สินค้าตัวไหนลงตะกร้าครับ บอกชื่อรุ่นได้เลย');
    return { text, cards: ask.map((p) => p.id) };
  }
  const available = items.filter((p) => p.stock > 0);
  const lines = available.map((p) => `- ${p.name} (${p.sku}) × ${Math.min(qty, p.stock)}`);
  const soldOut = items.filter((p) => !p.stock).map((p) => `- ${p.name} (${p.sku})`);
  const text = [
    lines.length && `${en ? 'Added to your cart (up to the stock available):' : 'ใส่ตะกร้าให้แล้วครับ (ไม่เกินจำนวนในสต็อก):'}\n${lines.join('\n')}`,
    soldOut.length && `${en ? 'Sold out, not added:' : 'สินค้าหมด ใส่ให้ไม่ได้:'}\n${soldOut.join('\n')}`,
  ].filter(Boolean).join('\n\n');
  return {
    text,
    cards: items.map((p) => p.id),
    add: available.length ? { ids: available.map((p) => p.id), qty } : undefined,
  };
}
