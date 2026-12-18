import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardMetrics } from '../src/services/dashboardMetrics.js';

test('dashboard derives stock, request metrics, savings and activity from records', () => {
  const now = new Date(2026, 11, 18, 12);
  const createdAt = new Date(2026, 11, 18, 11, 30).toISOString();
  const acceptedAt = new Date(2026, 11, 18, 11, 40).toISOString();
  const metrics = dashboardMetrics({ inventory: [{ sku: 'A', qty: 5, category: 'Bearings', updatedAt: createdAt }], orders: [], notifications: [], requests: [
    { id: '1', direction: 'outgoing', status: 'Open', urgency: 'SOS Urgent', createdAt },
    { id: '2', direction: 'outgoing', status: 'Accepted', createdAt, acceptedAt, qty: 2,
      offers: [{ unitPrice: 100 }, { unitPrice: 80 }], acceptedOffer: { unitPrice: 80 } },
  ] }, now);
  assert.equal(metrics.units, 5); assert.equal(metrics.open, 1); assert.equal(metrics.urgent, 1);
  assert.equal(metrics.averageMinutes, 10); assert.equal(metrics.savings, 40);
  assert.equal(metrics.days.at(-1).requests, 2); assert.ok(metrics.events.length > 0);
});
