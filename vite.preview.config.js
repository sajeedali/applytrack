/** Dev-preview server only — the real build is scripts/build.js. */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  root: 'src/popup',
  plugins: [react(), tailwind()],
  server: { port: 4710, strictPort: true },
});
