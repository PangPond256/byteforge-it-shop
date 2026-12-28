// เรียกโมเดลที่รันในเครื่องผ่าน Ollama — ข้อมูลสินค้าและบทสนทนาไม่ออกนอกเครื่อง
import { config } from '../config.js';

// โหลดโมเดลเข้าหน่วยความจำตั้งแต่เปิดเซิร์ฟเวอร์ คำถามแรกจะได้ไม่ต้องรอ (ไม่มี Ollama ก็ข้ามไป)
export function warmUp() {
  const { url, model, numCtx } = config.ollama;
  fetch(`${url}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(300_000),
    body: JSON.stringify({ model, keep_alive: '30m', options: { num_ctx: numCtx } }),
  }).catch(() => {});
}

export const ollama = {
  async *chat(messages) {
    const { url, model, numCtx } = config.ollama;
    const res = await fetch(`${url}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(300_000),
      body: JSON.stringify({
        model, messages, stream: true, keep_alive: '30m',
        options: { num_ctx: numCtx, temperature: 0.2, num_predict: 900 },
      }),
    });
    if (!res.ok) throw new Error(`Ollama ${res.status}: ${await res.text()}`);
    const decoder = new TextDecoder();
    let buffer = '';
    for await (const chunk of res.body) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines.filter(Boolean)) {
        const data = JSON.parse(line);
        if (data.error) throw new Error(data.error);
        if (data.message?.content) yield data.message.content;
      }
    }
  },
};
