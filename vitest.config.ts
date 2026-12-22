import path from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
    // clear call history between tests, but keep implementations
    clearMocks: true,
    coverage: {
      provider: 'v8',
      reporters: ['text', 'html', 'json'],
      include: ['src/**'],
      exclude: ['src/main.ts', 'src/shims-vue.d.ts', 'src/index.html', 'src/assets/**']
    }
  }
});