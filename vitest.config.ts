import path from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

/**
 * Nur im Test relevant: Die App wird mit webpack gebaut, wo `require()` auch
 * Asset-Dateien auflöst. Unter Vitest (ESM) gibt es dieses Asset-`require`
 * nicht, deshalb wird der Aufruf in App.vue (`require('@/assets/logo.png')`)
 * durch den Pfad-String ersetzt. Aufrufe von `require('<package>.json')`
 * funktionieren auch unter Vitest und bleiben unberührt.
 */
const stubAssetRequire: Plugin = {
  name: 'enerki:stub-asset-require',
  enforce: 'post',
  transform(code, id) {
    if (!id.endsWith('.vue') || !code.includes('require(')) return;
    if (!/require\(\s*(['"])@\/assets\//.test(code)) return;
    return {
      code: code.replace(/require\(\s*(['"])(@\/assets\/[^'"]+)\1\s*\)/g, "'$2'"),
      map: null
    };
  }
};

export default defineConfig({
  plugins: [vue(), stubAssetRequire],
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