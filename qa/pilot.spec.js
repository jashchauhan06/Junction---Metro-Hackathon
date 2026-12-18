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
