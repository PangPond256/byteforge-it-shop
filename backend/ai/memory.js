// จำบทสนทนา: ส่งข้อความล่าสุดเต็ม ๆ และสรุปคำถามเก่าของลูกค้าไว้ไม่ให้ลืม
const RECENT_CHARS = 6000;
const OLDER_MESSAGES = 30;

export function withMemory(system, history, message) {
  const recent = [];
  let size = 0;
  let i = history.length - 1;
  for (; i >= 0 && size + history[i].content.length <= RECENT_CHARS; i--) {
    size += history[i].content.length;
    recent.unshift({ role: history[i].role, content: history[i].content });
  }
  const older = history.slice(0, i + 1).filter((m) => m.role === 'user').slice(-OLDER_MESSAGES);
  if (older.length) {
    system += `\n\nEarlier in this same conversation the user also said (remember these):\n` +
      older.map((m) => `- ${m.content.slice(0, 200)}`).join('\n');
  }
  return [{ role: 'system', content: system }, ...recent, { role: 'user', content: message }];
}
