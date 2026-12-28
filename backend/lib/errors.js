// ข้อผิดพลาดที่แสดงให้ผู้ใช้เห็นได้ เก็บทั้งข้อความไทยและอังกฤษ
export class HttpError extends Error {
  constructor(status, th, en = th) {
    super(th);
    this.status = status;
    this.en = en;
  }
}

export function fail(status, th, en) {
  throw new HttpError(status, th, en);
}

export const langOf = (req) => (req.get('X-Lang') === 'en' ? 'en' : 'th');

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  const en = langOf(req) === 'en';
  let error = en ? 'Request failed' : 'คำขอไม่สำเร็จ';
  if (err instanceof HttpError) error = en ? err.en : err.message;
  res.status(status).json({ error });
}
