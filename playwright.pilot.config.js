import { randomUUID } from 'node:crypto';
import ordersConfig from './playwright.orders.config.js';
export default {
  ...ordersConfig,
  testMatch: 'pilot.spec.js',
  webServer: { ...ordersConfig.webServer, env: { EXCHANGE_DATA_DIR: `.data/test-pilot-${randomUUID()}`, EXCHANGE_DEMO_DATA: '1' } },
};
