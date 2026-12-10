import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the static build works from any path (artifact hosting, file server).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { assetsInlineLimit: 0 },
});
