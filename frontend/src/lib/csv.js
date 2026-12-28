export function toCsv(heads, rows) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = `'${s}`; // กันสูตรใน Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [heads, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

export function downloadCsv(name, heads, rows) {
  // BOM ให้ Excel อ่านภาษาไทยถูก
  const url = URL.createObjectURL(new Blob(['\uFEFF' + toCsv(heads, rows)], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

// อ่านไฟล์นับจากคลัง: คอลัมน์แรก SKU คอลัมน์สุดท้ายคือจำนวนที่นับได้
export function parseCounts(textValue) {
  const counts = new Map();
  const bad = [];
  textValue.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const cells = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, '').trim());
    const sku = cells[0];
    const qty = cells.at(-1);
    if (cells.length > 1 && /^\d+$/.test(qty)) counts.set(sku, (counts.get(sku) || 0) + Number(qty));
    else if (index > 0 && qty !== '') bad.push(index + 1);
  });
  return { counts, bad };
}
