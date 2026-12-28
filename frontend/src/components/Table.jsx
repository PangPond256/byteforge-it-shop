import { useLayoutEffect, useRef } from 'react';

// ตารางหลังบ้าน บนมือถือตารางที่เกิน 3 คอลัมน์จะเรียงเป็นการ์ด (ดู admin.css)
export function Table({ heads, children, className = '' }) {
  const body = useRef(null);
  // ใส่ชื่อคอลัมน์ให้ทุกช่อง เพื่อใช้เป็นป้ายกำกับในการ์ด
  useLayoutEffect(() => {
    for (const row of body.current.rows) {
      [...row.cells].forEach((cell, i) => { cell.dataset.label = heads[i] ?? ''; });
    }
  });
  return (
    <div className={`scroll ${heads.length > 3 ? 'stack' : ''} ${className}`}>
      <table>
        <thead><tr>{heads.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody ref={body}>{children}</tbody>
      </table>
    </div>
  );
}
