// QR ตัวอย่างไว้ดูหน้าตา: เป็นลายสุ่มที่สแกนไม่ได้โดยตั้งใจ ไม่มีเลขบัญชีหรือยอดเงินอยู่ข้างใน
// เมื่อจะรับเงินจริง ให้แทนด้วย QR จากธนาคารหรือผู้ให้บริการชำระเงิน
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';

const SIZE = 25;
const CORNERS = [[0, 0], [SIZE - 7, 0], [0, SIZE - 7]];

function modules(seed) {
  let state = [...seed].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const next = () => { state = (state * 1103515245 + 12345) >>> 0; return state >>> 16; };
  const cells = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const corner = CORNERS.some(([cx, cy]) => x >= cx - 1 && x <= cx + 7 && y >= cy - 1 && y <= cy + 7);
      if (!corner && next() % 2) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  return cells.join('');
}

export default function MockQr({ code, total }) {
  const { t } = useLang();
  return (
    <figure className="mock-qr">
      <svg viewBox={`-2 -2 ${SIZE + 4} ${SIZE + 4}`} role="img" aria-label={t('QR ตัวอย่าง สแกนไม่ได้', 'Sample QR, not scannable')}>
        <rect x="-2" y="-2" width={SIZE + 4} height={SIZE + 4} fill="#fff" />
        <path d={modules(code)} fill="#111827" />
        {CORNERS.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x + 0.5} y={y + 0.5} width="6" height="6" fill="none" stroke="#111827" />
            <rect x={x + 2} y={y + 2} width="3" height="3" fill="#111827" />
          </g>
        ))}
        <rect x="3" y="10" width="19" height="5" fill="#fff" stroke="#dc2626" strokeWidth="0.4" />
        <text x="12.5" y="13.6" textAnchor="middle" fontSize="3" fontWeight="700" fill="#dc2626">{t('ตัวอย่าง', 'SAMPLE')}</text>
      </svg>
      <figcaption>
        <b>{baht(total)}</b> · {code}
        <small>{t('QR จำลอง ยังสแกนจ่ายจริงไม่ได้ ใช้แสดงตัวอย่างหน้าจอเท่านั้น', 'Demo QR only; it cannot be paid. Shown as a preview.')}</small>
      </figcaption>
    </figure>
  );
}
