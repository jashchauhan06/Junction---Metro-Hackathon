import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('dashboard reflects inventory and accepts a live exchange quote', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await page.getByRole('button', { name: 'Increase SKF 6205-2RS quantity' }).click();
  await page.getByRole('button', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByRole('button', { name: /Parts in stock.*77/ })).toBeVisible();
  const supplier = `supplier-${randomUUID()}`, sku = `DASH-${randomUUID()}`;
  async function action(body) {
    const response = await page.request.post('/api/exchange', { data: body });
    expect(response.ok()).toBeTruthy(); return response.json();
  }
  await action({ action: 'publish', workspaceId: supplier, name: supplier, area: 'MIHAN', stock: [{ sku, qty: 3 }] });
  const created = await action({ action: 'create', workspaceId: 'ws-1', partCode: sku, qty: 2, radiusKm: 50, urgency: 'SOS Urgent', deadline: 'Need within 45 min' });
  const id = created.requests.find(r => r.partCode === sku).id;
  await action({ action: 'quote', workspaceId: supplier, requestId: id, unitPrice: 90, etaMin: 20 });
  const live = page.getByRole('heading', { name: 'Live request' }).locator('..').locator('..').locator('..');
  await expect(live.getByRole('heading', { name: sku })).toBeVisible({ timeout: 15000 });
  await live.getByRole('button', { name: 'Accept quote' }).click();
  await expect(live.getByRole('heading', { name: sku })).toHaveCount(0);
});
