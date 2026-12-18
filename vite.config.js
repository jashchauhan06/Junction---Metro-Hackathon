import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { requestExchangePlugin } from './server/requestExchange.js';
import { borrowExchangePlugin } from './server/borrowExchange.js';

const require = createRequire(import.meta.url);
function localOcrAssets() {
  const assets = {
    'worker.min.js': require.resolve('tesseract.js/dist/worker.min.js'),
    'core.wasm.js': require.resolve('tesseract.js-core/tesseract-core-lstm.wasm.js'),
    'eng.traineddata.gz': require.resolve('@tesseract.js-data/eng/4.0.0/eng.traineddata.gz'),
  };
  return {
    name: 'local-ocr-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split('?')[0].match(/^\/ocr\/([^/]+)$/)?.[1];
        if (!name || !assets[name]) return next();
        res.setHeader('Content-Type', name.endsWith('.js') ? 'application/javascript' : 'application/octet-stream');
        res.end(readFileSync(assets[name]));
      });
    },
    generateBundle() {
      for (const [name, path] of Object.entries(assets)) {
        this.emitFile({ type: 'asset', fileName: `ocr/${name}`, source: readFileSync(path) });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localOcrAssets(), requestExchangePlugin(), borrowExchangePlugin()],
  server: { watch: { ignored: ['**/.data/**', '**/test-results/**', '**/playwright-report/**'] } },
});
