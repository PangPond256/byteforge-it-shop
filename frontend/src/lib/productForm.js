// แปลงข้อมูลของฟอร์มแก้ไขสินค้า
export const readBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

// ข้อความบรรทัดละ "หัวข้อ: ค่า" <-> [[หัวข้อ, ค่า]]
export const parseSpecs = (value) => value.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
  const i = line.indexOf(':');
  return i > 0 ? [line.slice(0, i).trim(), line.slice(i + 1).trim()] : [line, '-'];
});

export const formatSpecs = (specs) => specs?.map(([k, v]) => `${k}: ${v}`).join('\n');
