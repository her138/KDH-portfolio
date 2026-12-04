import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: { output: {
      entryFileNames: 'assets/[name]-[hash].js',
      chunkFileNames: 'assets/[name]-[hash].js',
      assetFileNames: 'assets/[name]-[hash][extname]',
    } },
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true, cors: false, fs: { strict: true } },
  preview: { host: '127.0.0.1', cors: false },
});
