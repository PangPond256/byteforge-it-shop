// ไอคอนประจำหมวดสินค้า (วาดเอง ใช้ในแถบซ้าย การ์ดที่ยังไม่มีรูป และสไลด์)
import { CATEGORIES } from '../../../shared/catalog.js';

const PATHS = {
  notebook: <><rect x="4" y="4" width="16" height="11" rx="2" /><path d="M2 19h20l-2-4H4z" /></>,
  cpu: <><rect x="6" y="6" width="12" height="12" rx="2" /><rect x="10" y="10" width="4" height="4" /><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" /></>,
  mainboard: <><rect x="3" y="3" width="18" height="18" rx="2" /><rect x="7" y="7" width="6" height="6" /><path d="M16 7v6M18 7v6M7 17h10" /></>,
  ram: <><path d="M2 7h20v8H2zM5 15v3M9 15v3M15 15v3M19 15v3" /><path d="M6 10v2M10 10v2M14 10v2M18 10v2" /></>,
  gpu: <><path d="M2 5v15M2 7h19v10H2M6 17v3h8v-3" /><circle cx="9" cy="12" r="2.5" /><circle cx="16" cy="12" r="2.5" /></>,
  storage: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 14h18M7 17h.01M11 17h.01" /></>,
  psu: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m12 8-3 4h4l-3 4" /><path d="M17 9v6" /></>,
  case: <><rect x="6" y="2" width="12" height="20" rx="2" /><circle cx="12" cy="15" r="3" /><path d="M9 6h6M9 9h6" /></>,
  cooler: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2" /><path d="M12 10c-1-4 2-6 4-4s0 4-2.5 4.5M14 12c4-1 6 2 4 4s-4 0-4.5-2.5M12 14c1 4-2 6-4 4s0-4 2.5-4.5M10 12c-4 1-6-2-4-4s4 0 4.5 2.5" /></>,
  monitor: <><rect x="2" y="3" width="20" height="13" rx="2" /><path d="M8 21h8M12 16v5" /></>,
  gear: <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></>,
  all: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  build: <path d="M14.5 5.5a4 4 0 0 0 5 5L21 9a6 6 0 0 1-8 7l-6 5-3-3 5-6a6 6 0 0 1 7-8z" />,
};

// หมวดที่เพิ่มเองใช้ไอคอนที่ผู้ดูแลเลือกไว้
export default function CategoryIcon({ category, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[CATEGORIES[category]?.icon ?? category] ?? PATHS.build}</svg>
  );
}
