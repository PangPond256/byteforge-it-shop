const MAX_SIDE = 1600;

// ย่อรูปในเบราว์เซอร์ก่อนส่ง (รูปจากมือถือมักใหญ่เกินกำหนด) คืน base64 ของ JPEG
export async function resizedBase64(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff'; // พื้นโปร่งใสจะไม่กลายเป็นสีดำ
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
}
