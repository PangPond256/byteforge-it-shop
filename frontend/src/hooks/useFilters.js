// ตัวกรองสินค้าเก็บใน URL ให้แถบซ้าย ช่องค้นหา และหน้าสินค้าใช้ร่วมกัน (แชร์ลิงก์ได้)
import { useSearchParams } from 'react-router-dom';

export function useFilters() {
  const [params, setParams] = useSearchParams();
  const update = (change) => setParams((current) => {
    const next = new URLSearchParams(current);
    change(next);
    return next;
  }, { replace: true });

  return {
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
