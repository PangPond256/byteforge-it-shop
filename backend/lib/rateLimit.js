// จำกัดจำนวนครั้งต่อช่วงเวลา (เก็บในหน่วยความจำ)
export function createRateLimiter(max, windowMs) {
  const uses = new Map(); // key -> { count, until }
  return {
    // นับหนึ่งครั้ง คืน false ถ้าเกินโควตาแล้ว
    hit(key) {
      let use = uses.get(key);
      if (!use || use.until < Date.now()) uses.set(key, (use = { count: 0, until: Date.now() + windowMs }));
      if (use.count >= max) return false;
      use.count++;
      return true;
    },
    reset: (key) => uses.delete(key),
  };
}
