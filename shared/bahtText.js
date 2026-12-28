// จำนวนเงิน (บาทเต็ม) เป็นตัวหนังสือภาษาไทย สำหรับใบเสร็จ
const DIGITS = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
const PLACES = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];

function words(n, hasHigher) {
  if (n >= 1_000_000) return `${words(Math.floor(n / 1_000_000), false)}ล้าน${words(n % 1_000_000, true)}`;
  let out = '';
  for (let place = 5; place >= 0; place--) {
    const d = Math.floor(n / 10 ** place) % 10;
    if (!d) continue;
    if (place === 1 && d === 1) out += 'สิบ';
    else if (place === 1 && d === 2) out += 'ยี่สิบ';
    else if (place === 0 && d === 1 && (hasHigher || n > 1)) out += 'เอ็ด';
    else out += DIGITS[d] + PLACES[place];
  }
  return out;
}

export const bahtText = (amount) => `${amount ? words(amount, false) : 'ศูนย์'}บาทถ้วน`;
