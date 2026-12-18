import ordersConfig from './playwright.orders.config.js';
export default { ...ordersConfig, testMatch: 'dashboard.spec.js',
  webServer: { ...ordersConfig.webServer, env: { EXCHANGE_DATA_DIR: '.data/test-dashboard', EXCHANGE_DEMO_DATA: '0' } } };
