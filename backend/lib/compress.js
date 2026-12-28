// บีบอัดสิ่งที่ส่งให้เบราว์เซอร์ และให้แคชไฟล์หน้าเว็บ เพื่อให้มือถือโหลดเร็ว
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompress, constants, gzipSync } from 'node:zlib';
import { promisify } from 'node:util';

const brotli = promisify(brotliCompress);
const MIN_BYTES = 2048; // เล็กกว่านี้บีบแล้วไม่คุ้ม

// คำตอบข้อความ/JSON ของ API (เช่น รายการสินค้า)
export function compressText(req, res, next) {
  const send = res.send;
  res.send = function sendCompressed(body) {
    if (typeof body === 'string' && body.length > MIN_BYTES && req.acceptsEncodings('gzip') === 'gzip') {
      this.set('Content-Encoding', 'gzip').vary('Accept-Encoding');
      return send.call(this, gzipSync(body));
    }
    return send.call(this, body);
  };
  next();
}

// ไฟล์ใน /assets มีรหัสในชื่อ เนื้อหาเปลี่ยนชื่อก็เปลี่ยน จึงแคชได้ยาว และบีบครั้งเดียวเก็บไว้ในหน่วยความจำ
export function compressedAssets(dir) {
  const cache = new Map();
  const types = { js: 'application/javascript', css: 'text/css' };
  return async (req, res, next) => {
    const match = /^\/([\w-]+(?:\.[\w-]+)*\.(js|css))$/.exec(req.path);
    if (!match || req.acceptsEncodings('br') !== 'br') return next();
    const [, name, ext] = match;
    if (!cache.has(name)) {
      const raw = await readFile(join(dir, name)).catch(() => null);
      if (!raw) return next();
      cache.set(name, await brotli(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }));
    }
    res.set({
      'Content-Type': `${types[ext]}; charset=utf-8`,
      'Content-Encoding': 'br',
      'Cache-Control': 'public, max-age=31536000, immutable',
      Vary: 'Accept-Encoding',
    });
    res.end(cache.get(name));
  };
}
