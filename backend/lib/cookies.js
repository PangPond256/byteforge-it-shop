// อ่านและตั้งคุกกี้ของระบบ (ค่าเป็นเลขฐานสิบหกเท่านั้น)
export const readCookie = (req, name) =>
  new RegExp(`(?:^|;\\s*)${name}=([a-f0-9]+)`).exec(req.headers.cookie || '')?.[1];

export const setCookie = (res, name, value, maxAge) =>
  res.cookie(name, value, { httpOnly: true, sameSite: 'strict', maxAge });
