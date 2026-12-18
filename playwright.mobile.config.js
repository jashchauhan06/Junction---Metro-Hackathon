import ordersConfig from './playwright.orders.config.js';
export default {
  ...ordersConfig,
  testMatch: 'mobile.spec.js',
  webServer: { ...ordersConfig.webServer, env: { EXCHANGE_DATA_DIR: '.data/test-mobile', EXCHANGE_DEMO_DATA: '0' } },
};
