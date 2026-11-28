import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const API = process.env.VITE_API_PROXY ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [react()],
  // usa o código-fonte do pacote compartilhado (ESM) em vez do build CommonJS da API
  resolve: { alias: { '@svad/shared': fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url)) } },
  server: {
    port: 5173,
    proxy: { '/api': API, '/socket.io': { target: API, ws: true } },
  },
  test: { environment: 'jsdom', setupFiles: ['./src/test-setup.ts'], globals: true },
});
