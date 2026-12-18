import inventoryConfig from './playwright.inventory.config.js';
export default { ...inventoryConfig, testMatch: 'orders.spec.js',
  use: { ...inventoryConfig.use, baseURL: 'http://127.0.0.1:5179' },
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 5179 --strictPort',
    url: 'http://127.0.0.1:5179', reuseExistingServer: false, env: { EXCHANGE_DATA_DIR: '.data/test-orders', EXCHANGE_DEMO_DATA: '0' } } };
