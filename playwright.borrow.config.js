import { randomUUID } from 'node:crypto';
import ordersConfig from './playwright.orders.config.js';
export default { ...ordersConfig, testMatch: 'borrow.spec.js',
  webServer: { ...ordersConfig.webServer, env: { EXCHANGE_DATA_DIR: `.data/test-borrow-${randomUUID()}`, EXCHANGE_DEMO_DATA: '0' } } };
