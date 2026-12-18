import test from 'node:test';
import assert from 'node:assert/strict';
import { exchangeAction, seedPilot } from '../server/requestExchange.js';
import { dashboardMetrics } from '../src/services/dashboardMetrics.js';
import { INITIAL_INVENTORY } from '../src/data/pagesData.js';

test('pilot requests, quotes and stock changes remain interactive', () => {
  const db = { workspaces: {}, requests: [] };
  exchangeAction(db, { action: 'publish', workspaceId: 'ws-1', name: 'Vidarbha Tools', area: 'Hingna MIDC', stock: [] });
  seedPilot(db);
  const requests = exchangeAction(db, { action: 'publish', workspaceId: 'ws-1', name: 'Vidarbha Tools', area: 'Hingna MIDC', stock: [] });
  assert.equal(requests.length, 3);
  const urgent = requests.find(r => r.urgency === 'SOS Urgent');
  assert.equal(urgent.offers.length, 3);
  const metrics = dashboardMetrics({ requests, inventory: INITIAL_INVENTORY, orders: [], notifications: [], pilotDemo: true, pilotStartedAt: db.pilotStartedAt });
  assert.equal(metrics.units, 1248);
  assert.equal(metrics.open, 3);
  const changed = dashboardMetrics({ requests, inventory: [...INITIAL_INVENTORY, { sku: 'NEW', qty: 2, category: 'New' }], orders: [], notifications: [], pilotDemo: true, pilotStartedAt: db.pilotStartedAt });
  assert.equal(changed.units, 1250);
  const accepted = exchangeAction(db, { action: 'accept', workspaceId: 'ws-1', requestId: urgent.id, supplierId: urgent.offers[0].supplierId });
  assert.equal(accepted.find(r => r.id === urgent.id).status, 'Accepted');
  seedPilot(db);
  assert.equal(db.requests.length, 3);
});
