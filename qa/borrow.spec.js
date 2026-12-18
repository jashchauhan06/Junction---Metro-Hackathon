import { test, expect } from '@playwright/test';

test('borrow page records agreements and completes a pilot loan across reloads', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Borrow & exchange' }).click();
  await expect(page.getByRole('heading', { name: 'FLUKE 376 FC' })).toBeVisible();
  await page.getByRole('tab', { name: /Available to Borrow/ }).click();
  await page.getByRole('button', { name: 'Request Borrow' }).first().click();
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Borrow request recorded' })).toBeVisible();
  const card = page.locator('article').filter({ has: page.getByRole('heading', { name: 'SKF TMFT 36' }) });
  await card.getByRole('button', { name: 'Confirm Return / Replaced' }).click();
  await expect(card).toContainText('Returned');
  await page.reload();
  await page.getByRole('button', { name: 'Borrow & exchange' }).click();
  await expect(page.locator('article').filter({ has: page.getByRole('heading', { name: 'SKF TMFT 36' }) })).toContainText('Returned');
  await page.getByRole('tab', { name: 'New Agreement' }).click();
  await page.getByLabel('Part / tool code').fill('TEST-TOOL');
  await page.getByLabel('Description').fill('Test kit');
  await page.getByLabel('Partner').fill('Local supplier');
  await page.getByRole('button', { name: 'Create Agreement' }).click();
  await expect(page.getByRole('heading', { name: 'TEST-TOOL' })).toBeVisible();
});
