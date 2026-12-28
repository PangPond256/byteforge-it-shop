import { getLang } from '../i18n.jsx';

function request(url, body, method) {
  return fetch(url, {
    method,
    headers: { 'X-Lang': getLang(), ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
}

async function failure(res) {
  const data = await res.json().catch(() => ({
    error: getLang() === 'en' ? 'Cannot reach the server' : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้',
  }));
  return Object.assign(new Error(data.error), { status: res.status });
}

export async function api(url, body, method = body ? 'POST' : 'GET') {
  const res = await request(url, body, method);
  if (!res.ok) throw await failure(res);
  return res.json();
}

// รับคำตอบทีละบรรทัด (NDJSON) เพื่อแสดงข้อความระหว่างที่ AI กำลังพิมพ์
export async function apiStream(url, body, onEvent) {
  const res = await request(url, body, 'POST');
  if (!res.ok) throw await failure(res);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    lines.filter(Boolean).forEach((line) => onEvent(JSON.parse(line)));
  }
}
