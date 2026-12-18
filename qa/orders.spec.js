import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

async function exchange(page, body) {
  const response = await page.request.post('/api/exchange', { data: body });
  expect(response.ok()).toBeTruthy();
  return (await response.json()).requests;
}

test('reserve, dispatch, verify, update stock and persist a purchase', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Find parts' }).click();
  await page.getByRole('button', { name: 'Reserve', exact: true }).first().click();
  await page.getByRole('button', { name: 'Orders', exact: true }).click();
  const card = page.locator('article').first();
  await expect(card).toContainText('Reserved');
  await card.getByRole('button', { name: 'Invoice' }).click();
  await expect(page.getByRole('dialog', { name: 'Order invoice' })).toContainText('SKF 6205-2RS');
  await page.getByRole('button', { name: 'Close invoice' }).click();
  await card.getByRole('button', { name: 'Mark dispatched' }).click();
  await card.getByRole('button', { name: 'Show local handover code' }).click();
  const code = await card.locator('span').filter({ hasText: /^\d{4}$/ }).innerText();
  await card.getByLabel('Handover code').fill('0000');
  await card.getByRole('button', { name: 'Confirm handover' }).click();
  await expect(card.getByRole('alert')).toContainText('Incorrect');
  await card.getByLabel('Handover code').fill(code);
  await card.getByRole('button', { name: 'Confirm handover' }).click();
  await expect(card).toContainText('Handover Confirmed');
  await page.reload();
  await page.getByRole('button', { name: 'Orders', exact: true }).click();
  await expect(page.locator('article').first()).toContainText('Handover Confirmed');
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'SKF 6205-2RS' })).toContainText('5');
});

test('record a sale, mark pickup ready and deduct inventory', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Requests/ }).first().click();
  await expect(page.getByText('Exchange connected · refreshes automatically')).toBeVisible();
  const buyer = `buyer-${randomUUID()}`;
  await exchange(page, { action: 'publish', workspaceId: buyer, name: buyer, area: 'Hingna MIDC', stock: [] });
  const [request] = await exchange(page, { action: 'create', workspaceId: buyer, partCode: 'OMRON E2E-X5ME1', qty: 1, radiusKm: 5, urgency: 'SOS Urgent' });
  await page.getByRole('button', { name: /Incoming SOS/ }).click();
  const incoming = page.locator('article').filter({ hasText: request.id });
  await incoming.getByLabel('Unit price').fill('100', { timeout: 15000 });
  await incoming.getByLabel('ETA minutes').fill('15');
  await incoming.getByRole('button', { name: 'Send quote' }).click();
  await exchange(page, { action: 'accept', workspaceId: buyer, requestId: request.id, supplierId: 'ws-1' });
  await page.getByRole('button', { name: 'Orders', exact: true }).click();
  await page.getByRole('button', { name: /Sales \/ Dispatches/ }).click();
  const card = page.locator('article').filter({ hasText: buyer });
  await expect(card).toBeVisible({ timeout: 15000 });
  await card.getByRole('button', { name: 'Mark ready for pickup' }).click();
  await card.getByRole('button', { name: 'Show local handover code' }).click();
  const code = await card.locator('span').filter({ hasText: /^\d{4}$/ }).innerText();
  await card.getByLabel('Handover code').fill(code);
  await card.getByRole('button', { name: 'Confirm handover' }).click();
  await expect(card).toContainText('Handover Confirmed');
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'OMRON E2E-X5ME1' })).toContainText('7');
});

test('cancel a reserved order and filter by status', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Orders', exact: true }).click();
  await page.getByRole('button', { name: /Sales \/ Dispatches/ }).click();
  const card = page.locator('article').filter({ hasText: 'ORD-S-112' });
  await card.getByRole('button', { name: 'Cancel order' }).click();
  await card.getByRole('button', { name: 'Yes, cancel' }).click();
  await page.getByLabel('Filter order status').selectOption('Cancelled');
  await expect(page.locator('article')).toHaveCount(1);
  await expect(card).toContainText('Cancelled');
});

test('request reservation creates a quantity-aware order and cancellation releases the request', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Requests/ }).first().click();
  await expect(page.getByText('Exchange connected · refreshes automatically')).toBeVisible();
  const supplier = `supplier-${randomUUID()}`;
  const sku = `TEST-ORDER-${randomUUID()}`;
  await exchange(page, { action: 'publish', workspaceId: supplier, name: supplier, area: 'Hingna MIDC', stock: [{ sku, qty: 3 }] });
  await page.getByRole('button', { name: 'New SOS / Request' }).click();
  await page.getByLabel('Part code').fill(sku);
  await page.getByLabel('Quantity').fill('2');
  await page.getByRole('button', { name: 'Broadcast request' }).click();
  const card = page.locator('article').filter({ hasText: sku });
  const id = await card.locator('div').filter({ hasText: /^REQ-[A-F0-9-]+$/ }).first().innerText();
  await exchange(page, { action: 'quote', workspaceId: supplier, requestId: id, unitPrice: 500, etaMin: 20 });
  await card.getByRole('button', { name: 'Accept quote' }).click({ timeout: 15000 });
  await page.getByRole('button', { name: 'Orders', exact: true }).click();
  const orderCard = page.locator('article').filter({ hasText: sku });
  await expect(orderCard).toContainText('Qty 2');
  await expect(orderCard).toContainText('₹1,000');
  await orderCard.getByRole('button', { name: 'Cancel order' }).click();
  await orderCard.getByRole('button', { name: 'Yes, cancel' }).click();
  await page.getByRole('button', { name: /Requests/ }).first().click();
  await expect(card).toContainText('Cancelled');
});
