import { defineConfig } from 'vite';

// The private test page of a coming version (testpage.html, src/testhub): the whole game with a list of what to check. Not part of the
// website or of the apps. `npm run build:testpage` writes dist-test/.
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify('test') },
  build: { outDir: 'dist-test', chunkSizeWarningLimit: 4000, rollupOptions: { input: { test: 'testpage.html' } } },
});
