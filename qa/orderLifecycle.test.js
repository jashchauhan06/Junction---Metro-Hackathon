import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrder, advanceOrder, confirmOrder, applyOrderStock } from '../src/services/orderLifecycle.js';

test('dispatch and OTP guard prevent premature or repeated handover', () => {
  const order = createOrder({ partCode: 'ABC', partName: 'Bearing', counterparty: 'Supplier', qty: 2, total: 100 });
  assert.throws(() => confirmOrder(order, order.otp), /Dispatch/);
  const dispatched = advanceOrder(order);
  assert.throws(() => confirmOrder(dispatched, '0000'), /Incorrect/);
  const done = confirmOrder(dispatched, order.otp);
  assert.equal(done.stage, 'Handover Confirmed');
  assert.throws(() => confirmOrder(done, order.otp), /Dispatch/);
});
test('pickup and stock updates respect sale availability', () => {
  const order = { type: 'sale', partCode: 'ABC', qty: 3, mode: 'Buyer Self-Pickup', stage: 'Reserved' };
  assert.equal(advanceOrder(order).stage, 'Ready for Pickup');
  assert.throws(() => applyOrderStock([{ sku: 'ABC', qty: 2 }], order), /Insufficient/);
  assert.equal(applyOrderStock([{ sku: 'ABC', qty: 5 }], order)[0].qty, 2);
  assert.equal(applyOrderStock([{ sku: 'ABC', qty: 5 }], { ...order, type: 'purchase' })[0].qty, 8);
});
