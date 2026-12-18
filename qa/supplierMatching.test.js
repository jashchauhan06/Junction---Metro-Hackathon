import test from 'node:test';
import assert from 'node:assert/strict';
import { matchSuppliers } from '../src/services/supplierMatching.js';

const catalog = [{ sku: 'SKF 6205-2RS', offers: [
  { supplier: 'Slow', stock: 9, distanceKm: 2, etaMin: 40, verified: true },
  { supplier: 'Fast', stock: 4, distanceKm: 4, etaMin: 15, verified: true },
  { supplier: 'Outside', stock: 9, distanceKm: 8, etaMin: 10 },
  { supplier: 'Low stock', stock: 1, distanceKm: 1, etaMin: 5 },
] }];
const request = { partCode: 'skf 6205-2rs', qty: 3, radiusKm: 5 };

test('filters by exact code, quantity and radius, then ranks by ETA', () => {
  assert.deepEqual(matchSuppliers(request, catalog).map(x => x.supplier), ['Fast', 'Slow']);
});
test('respects target, invalid inputs and distinct part numbers', () => {
  assert.deepEqual(matchSuppliers({ ...request, targetName: 'Slow' }, catalog).map(x => x.supplier), ['Slow']);
  assert.deepEqual(matchSuppliers({ ...request, partCode: 'SKF 6205-2R' }, catalog), []);
  assert.deepEqual(matchSuppliers({ ...request, qty: -1 }, catalog), []);
});
