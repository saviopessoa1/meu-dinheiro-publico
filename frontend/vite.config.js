import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 8080,
    strictPort: true, // falha em vez de trocar de porta
    host: true,
    allowedHosts: ['meusistema.local'],
  },
  preview: {
    port: 8080,
    strictPort: true,
    host: true,
    allowedHosts: ['meusistema.local'],
  },
});
