import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 빌드 결과는 Flask가 /static/app/ 아래로 서빙한다 (dashboard/app.py의 SPA_DIR).
// 개발 중(npm run dev)에는 API·로그인을 로컬 Flask(5000)로 넘겨 같은 쿠키로 동작한다.
const backend = process.env.LOTTO_BACKEND ?? 'http://127.0.0.1:5000';

export default defineConfig({
  plugins: [react()],
  base: '/static/app/',
  build: {
    outDir: '../dashboard/static/app',
    emptyOutDir: true,
  },
  server: {
    proxy: {
      '/api': backend,
      '/login': backend,
      '/logout': backend,
    },
  },
});
