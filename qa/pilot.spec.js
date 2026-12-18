import { test, expect } from '@playwright/test';

test('pilot dashboard shows the original sample experience and accepts a quote', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Active requests.*3.*1 urgent/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Parts in stock.*1,248/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Avg. sourcing time.*24 min/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Est. savings.*₹2.4L/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'SKF 6205-2RS' })).toBeVisible();
  await page.getByRole('button', { name: 'Accept quote' }).click();
  await expect(page.getByRole('button', { name: /Active requests.*2/ })).toBeVisible();
  await page.getByRole('button', { name: 'Orders', exact: true }).click();
  await expect(page.getByText('SKF 6205-2RS').first()).toBeVisible();
});

test('live quote selection fits a narrow mobile screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  await expect(page.getByText('Pilot demo workspace', { exact: false })).toBeVisible();
  const response = await page.request.post('/api/exchange', { data: {
    action: 'create', workspaceId: 'ws-1', partCode: 'SKF 6205-2RS', qty: 1,
    radiusKm: 8, urgency: 'SOS Urgent', deadline: 'Need within 45 min',
  } });
  expect(response.ok()).toBeTruthy();
  const created = (await response.json()).requests.find(r => !r.demo && r.status === 'Open');
  expect(created).toBeTruthy();
  await page.reload();
  await page.getByLabel('Select live request').selectOption(created.id);
  const offers = page.locator('.live-offers');
  await expect(offers.getByRole('radio', { name: 'Select Metro Spares' })).toBeVisible();
  await offers.getByRole('radio', { name: 'Select Metro Spares' }).check();
  const bounds = await offers.evaluate(el => ({ width: el.clientWidth, scroll: el.scrollWidth }));
  expect(bounds.scroll).toBeLessThanOrEqual(bounds.width + 1);
  await page.getByRole('button', { name: 'Accept quote' }).click();
  await expect(page.getByLabel('Select live request').locator(`option[value="${created.id}"]`)).toHaveCount(0);
});
