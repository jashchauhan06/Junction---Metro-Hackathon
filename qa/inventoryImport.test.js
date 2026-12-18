import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, validateRows, registerTextToRows, mergeInventory } from '../src/services/inventoryImport.js';

test('CSV handles quoted fields and validates stock counts', () => {
  const rows = validateRows(parseCsv('SKU,Qty,Name\r\nABC,3,"Bearing, sealed"\r\n'));
  assert.equal(rows[0].name, 'Bearing, sealed');
  assert.equal(rows[0].qty, 3);
  assert.throws(() => validateRows(parseCsv('SKU,Qty\nABC,-1')), /quantity/);
  assert.throws(() => validateRows(parseCsv('SKU,Qty\nABC,1\nabc,2')), /duplicate/);
  assert.throws(() => parseCsv('SKU,Qty\n"ABC,1'), /quote/);
});
test('register entries merge without changing existing privacy', () => {
  const rows = registerTextToRows('SKF 6205-2RS 4');
  const result = mergeInventory([{ id: 'a', sku: 'SKF 6205-2RS', qty: 9, privateMatch: true }], rows, 'Register scan', 123);
  assert.equal(result.length, 1);
  assert.equal(result[0].qty, 4);
  assert.equal(result[0].privateMatch, true);
  assert.equal(result[0].updatedAt, 123);
});
