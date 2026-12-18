import { test, expect } from '@playwright/test';

test('login and signup routes are reachable and dashboard remains accessible', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Partner Sign In' })).toBeVisible({ timeout: 25000 });
  await page.getByRole('button', { name: 'Create Business Account' }).click();
  await expect(page).toHaveURL(/\/register$/);
  await page.getByRole('link', { name: 'Back to dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
});

test('profile menu opens and logout persists across reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Profile menu' }).click();
  await expect(page.getByRole('region', { name: 'Profile card' })).toContainText('Jash Chauhan');
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Partner Sign In' })).toBeVisible({ timeout: 25000 });
});
