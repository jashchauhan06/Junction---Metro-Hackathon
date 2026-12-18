export const TERMINAL_STAGES = ['Handover Confirmed', 'Cancelled'];
export const isTerminal = order => TERMINAL_STAGES.includes(order.stage);
export const isPickup = order => /pickup/i.test(order.mode || '');
export const nextDispatchStage = order => isPickup(order) ? 'Ready for Pickup' : 'Dispatched';
export const canConfirm = order => ['Dispatched', 'Ready for Pickup'].includes(order.stage);
export const formatRupees = value => `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export function parseRupees(value) {
  const match = String(value ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}
export function orderQuantity(order) {
  const embedded = String(order.partName || '').match(/[×x]\s*(\d+)\s*$/i);
  const quantity = Number(order.qty ?? embedded?.[1] ?? 1);
  return Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 1;
}
export function createOrder({ type = 'purchase', counterparty, partCode, partName, qty = 1, total, mode = 'Express Dispatch', eta = 'Awaiting dispatch', sourceKey }, now = new Date()) {
  const bytes = new Uint32Array(2); globalThis.crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, n => n.toString(16).padStart(8, '0')).join('').toUpperCase();
  const amount = typeof total === 'number' ? formatRupees(total) : total;
  const random = new Uint32Array(1); globalThis.crypto.getRandomValues(random);
  return { id: `ORD-${suffix}`, invoiceNo: `INV-${now.getFullYear()}-${suffix}`, type, counterparty,
    partCode, partName, qty, amount: amount || 'Not quoted', mode, eta, stage: 'Reserved',
    otp: String(1000 + random[0] % 9000), createdAt: now.toISOString(), sourceKey };
}
export function advanceOrder(order) {
  return order.stage === 'Reserved' ? { ...order, stage: nextDispatchStage(order), eta: isPickup(order) ? 'Ready at counter' : 'In transit' } : order;
}
export function confirmOrder(order, otp) {
  if (!canConfirm(order)) throw new Error('Dispatch or mark ready for pickup before confirming.');
  if (String(otp).trim() !== String(order.otp)) throw new Error('Incorrect handover code.');
  return { ...order, stage: 'Handover Confirmed', eta: 'Completed', completedAt: new Date().toISOString() };
}
export function applyOrderStock(inventory, order) {
  const normalize = s => String(s).trim().toUpperCase().replace(/\s+/g, ' ');
  const index = inventory.findIndex(item => normalize(item.sku) === normalize(order.partCode));
  const qty = orderQuantity(order), now = Date.now();
  if (order.type === 'sale' && (index < 0 || inventory[index].qty < qty)) throw new Error('Insufficient inventory to complete this sale.');
  const next = inventory.map(item => ({ ...item }));
  if (index >= 0) next[index] = { ...next[index], qty: next[index].qty + (order.type === 'sale' ? -qty : qty), freshness: 'Order handover', updatedAt: now };
  else next.push({ id: `inv-${now}`, sku: order.partCode, name: order.partName, qty, category: 'Other', condition: 'New', reserveMin: 4, privateMatch: false, freshness: 'Order handover', updatedAt: now });
  return next;
}
