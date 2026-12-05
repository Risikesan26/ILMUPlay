import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
  server: {
    // loopback-only by default; pass --host to share on the LAN explicitly
    host: process.env.VITE_HOST === 'true' ? true : '127.0.0.1',
    port: 5173,
    strictPort: mode === 'test' ? false : true,
  },
}));
