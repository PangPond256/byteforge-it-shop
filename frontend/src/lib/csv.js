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
