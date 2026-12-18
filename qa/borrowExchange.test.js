import test from 'node:test';
import assert from 'node:assert/strict';
import { borrowAction, borrowView, initialBorrowData } from '../server/borrowExchange.js';

test('borrow listing supports approval, return and persistence', () => {
  const db = initialBorrowData();
  const act = (workspaceId, action, fields = {}) => borrowAction(db, { workspaceId, workspaceName: workspaceId, action, ...fields });
  act('owner', 'list', { partCode: 'TOOL-1', partName: 'Tool kit', mode: 'Borrow & Return' });
  const listing = db.listings[0];
  const dueDate = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
  act('buyer', 'request', { listingId: listing.id, dueDate });
  const agreement = db.agreements[0];
  assert.equal(agreement.status, 'Pending');
  assert.throws(() => act('buyer', 'approve', { agreementId: agreement.id }));
  act('owner', 'approve', { agreementId: agreement.id });
  assert.equal(borrowView(db, 'buyer').agreements[0].status, 'Active');
  assert.equal(borrowView(db, 'owner').listings[0].reserved, true);
  act('buyer', 'return', { agreementId: agreement.id });
  assert.equal(agreement.status, 'Return requested');
  act('owner', 'confirmReturn', { agreementId: agreement.id });
  assert.equal(agreement.status, 'Returned');
  assert.equal(borrowView(db, 'owner').listings[0].reserved, false);
  const restored = JSON.parse(JSON.stringify(db));
  assert.equal(borrowView(restored, 'buyer').agreements[0].status, 'Returned');
});

test('pilot listings and manual agreements remain usable', () => {
  const db = initialBorrowData(), listing = db.listings[0];
  const dueDate = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
  borrowAction(db, { workspaceId: 'ws-1', action: 'request', listingId: listing.id, dueDate });
  const id = db.agreements[0].id;
  assert.equal(db.agreements[0].status, 'Active');
  borrowAction(db, { workspaceId: 'ws-1', action: 'return', agreementId: id });
  assert.equal(db.agreements[0].status, 'Returned');
  assert.equal(borrowView(db, 'ws-1').agreements.find(a => a.id === 'BRW-298').role, 'Supplied by you');
});
