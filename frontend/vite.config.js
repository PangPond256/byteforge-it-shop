import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
  // ไฟล์ที่ build แล้วอยู่ที่ dist/ ของโปรเจกต์ ให้ backend เสิร์ฟ
  build: { outDir: '../dist', emptyOutDir: true },
});
