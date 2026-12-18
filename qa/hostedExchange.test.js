import test from 'node:test';
import assert from 'node:assert/strict';
import { hostedAction } from '../server/hostedExchange.js';

function memoryStore() {
  const states = new Map();
  return {
    async read(name, initial) {
      if (!states.has(name)) states.set(name, { revision: 0, data: structuredClone(initial) });
      return structuredClone(states.get(name));
    },
    async save(name, revision, data) {
      if (states.get(name).revision !== revision) return false;
      states.set(name, { revision: revision + 1, data: structuredClone(data) });
      return true;
    },
  };
}

test('hosted exchange persists requests across calls and retries concurrent updates', async () => {
  const store = memoryStore();
  const publish = { action: 'publish', workspaceId: 'buyer', name: 'Buyer', area: 'Hingna MIDC', stock: [] };
  await hostedAction('exchange', 'POST', null, publish, store);
  await Promise.all(['A', 'B'].map(partCode => hostedAction('exchange', 'POST', null,
    { action: 'create', workspaceId: 'buyer', partCode, qty: 1, radiusKm: 5 }, store)));
  const result = await hostedAction('exchange', 'GET', 'buyer', null, store);
  assert.equal(result.requests.length, 2);
});

test('hosted borrow exchange retains listings and agreements', async () => {
  const store = memoryStore();
  await hostedAction('borrow', 'POST', null, { action: 'list', workspaceId: 'owner', workspaceName: 'Owner',
    partCode: 'T1', partName: 'Tool', mode: 'Borrow & Return' }, store);
  const view = await hostedAction('borrow', 'GET', 'buyer', null, store);
  const listing = view.listings.find(l => l.partCode === 'T1');
  const result = await hostedAction('borrow', 'POST', null, { action: 'request', workspaceId: 'buyer',
    listingId: listing.id, dueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10) }, store);
  assert.equal(result.agreements[0].status, 'Pending');
});
