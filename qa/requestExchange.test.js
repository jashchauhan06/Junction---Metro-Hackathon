import test from 'node:test';
import assert from 'node:assert/strict';
import { exchangeAction } from '../server/requestExchange.js';

test('matching, quoting, acceptance and stock commitments use published stock', () => {
  const db = { workspaces: {}, requests: [] };
  const act = (action, workspaceId, fields = {}) => exchangeAction(db, { action, workspaceId, ...fields });
  act('publish', 'buyer', { name: 'Buyer', area: 'Hingna MIDC', stock: [] });
  act('publish', 'supplier', { name: 'Supplier', area: 'Hingna MIDC', stock: [{ sku: 'ABC', qty: 3 }] });
  act('publish', 'far', { name: 'Far', area: 'Butibori MIDC', stock: [{ sku: 'ABC', qty: 10 }] });
  const [r] = act('create', 'buyer', { partCode: 'ABC', qty: 2, radiusKm: 5 });
  assert.equal(act('publish', 'supplier', { name: 'Supplier', area: 'Hingna MIDC', stock: [{ sku: 'ABC', qty: 3 }] })[0].direction, 'incoming');
  assert.deepEqual(act('publish', 'far', { name: 'Far', area: 'Butibori MIDC', stock: [{ sku: 'ABC', qty: 10 }] }), []);
  assert.throws(() => act('quote', 'far', { requestId: r.id, unitPrice: 10, etaMin: 20 }), /unavailable/);
  act('quote', 'supplier', { requestId: r.id, unitPrice: 10, etaMin: 20 });
  const [accepted] = act('accept', 'buyer', { requestId: r.id, supplierId: 'supplier' });
  assert.equal(accepted.status, 'Accepted');
  const [second] = act('create', 'buyer', { partCode: 'ABC', qty: 2, radiusKm: 5 });
  assert.throws(() => act('quote', 'supplier', { requestId: second.id, unitPrice: 10, etaMin: 20 }), /unavailable/);
  assert.equal(act('complete', 'supplier', { requestId: r.id }).find(item => item.id === r.id).status, 'Completed');
});
