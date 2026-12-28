import { useState } from 'react';
import { useLang } from '../i18n.jsx';
import { baht } from '../lib/format.js';

// ปัดเพดานแกนตั้งให้เป็นเลขกลม
function niceMax(value) {
  if (value <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].find((m) => m * step >= value) * step;
}

export function BarChart({ days }) {
  const { t } = useLang();
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...days.map((d) => d.revenue)));
  const W = 1000, H = 260, left = 70, bottom = 30;
  const top = 12; // เผื่อที่ให้ตัวเลขบนสุด
  const slot = (W - left) / days.length;
  const width = Math.max(1, Math.min(24, slot - 2));
  const y = (v) => top + (H - bottom - top) * (1 - v / max);
  const bar = (d, i) => {
    const x = left + i * slot + (slot - width) / 2;
    const h = H - bottom - y(d.revenue);
    const r = Math.min(4, width / 2, h);
    return `M${x},${H - bottom}v${-(h - r)}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}v${h - r}z`;
  };
  const shown = hover === null ? null : days[hover];
  return (
    <figure className="chart">
      <figcaption>
        {t('รายได้รายวัน (บาท)', 'Daily revenue (baht)')}
        <span className="muted">{shown
          ? `${shown.day} · ${baht(shown.revenue)} · ${shown.orders} ${t('คำสั่งซื้อ', 'orders')}`
          : t('ชี้ที่แท่งเพื่อดูรายละเอียด', 'Hover a bar for details')}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('กราฟแท่งรายได้รายวัน', 'Daily revenue bar chart')}>
        {[0, 0.5, 1].map((ratio) => (
          <g key={ratio}>
            <line x1={left} x2={W} y1={y(max * ratio)} y2={y(max * ratio)} className="gridline" />
            <text x={left - 8} y={y(max * ratio) + 4} textAnchor="end">{(max * ratio).toLocaleString('th-TH')}</text>
          </g>
        ))}
        {days.map((d, i) => (
          <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={left + i * slot} y="0" width={slot} height={H - bottom} fill="transparent" />
            {d.revenue > 0 && <path d={bar(d, i)} className={hover === i ? 'bar on' : 'bar'} />}
          </g>
        ))}
        <text x={left} y={H - 8}>{days[0].day}</text>
        <text x={W} y={H - 8} textAnchor="end">{days.at(-1).day}</text>
      </svg>
    </figure>
  );
}
