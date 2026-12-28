// ตัวกรองสินค้าเก็บใน URL ให้แถบซ้าย ช่องค้นหา และหน้าสินค้าใช้ร่วมกัน (แชร์ลิงก์ได้)
import { useSearchParams } from 'react-router-dom';

export function useFilters() {
  const [params, setParams] = useSearchParams();
  const update = (change) => setParams((current) => {
    const next = new URLSearchParams(current);
    change(next);
    return next;
  }, { replace: true });

  // สเปคที่เลือกเก็บเป็น f=หัวข้อ:ค่า ซ้ำได้หลายตัว
  const specs = {};
  for (const item of params.getAll('f')) {
    const at = item.indexOf(':');
    if (at > 0) (specs[item.slice(0, at)] ??= []).push(item.slice(at + 1));
  }

  return {
    specs,
    toggleSpec: (id, value) => update((next) => {
      const item = `${id}:${value}`;
      const chosen = next.getAll('f');
      next.delete('f');
      (chosen.includes(item) ? chosen.filter((x) => x !== item) : [...chosen, item])
        .forEach((x) => next.append('f', x));
    }),
    category: params.get('category') ?? '',
    q: params.get('q') ?? '',
    brands: params.getAll('brand'),
    min: params.get('min') ?? '',
    max: params.get('max') ?? '',
    sale: params.get('sale') ?? '',
    set: (key, value) => update((next) => (value ? next.set(key, value) : next.delete(key))),
    toggleBrand: (brand) => update((next) => {
      const chosen = next.getAll('brand');
      next.delete('brand');
      (chosen.includes(brand) ? chosen.filter((b) => b !== brand) : [...chosen, brand])
        .forEach((b) => next.append('brand', b));
    }),
    clear: () => setParams({}, { replace: true }),
  };
}
