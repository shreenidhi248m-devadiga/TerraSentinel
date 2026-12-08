import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        platform: resolve(import.meta.dirname, 'platform.html'),
        auth: resolve(import.meta.dirname, 'auth.html')
      }
    }
  }
});
