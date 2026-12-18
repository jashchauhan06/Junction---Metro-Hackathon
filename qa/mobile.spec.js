import { test, expect } from '@playwright/test';

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`workspace pages fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route('https://**/*', route => route.abort());
    await page.goto('/');
    for (const name of ['Dashboard', 'Find parts', 'Industrial map', 'Requests', 'Inventory', 'Orders', 'Borrow & exchange', 'Messages', 'Settings']) {
      if (width < 1024) await page.getByRole('button', { name: 'Open navigation' }).click();
      const sidebar = page.getByRole('complementary', { name: 'Workspace navigation' });
      await sidebar.getByRole('button', { name: new RegExp('^' + name.replace('&', '&')) }).click();
      await expect(page.getByRole('heading', { name, exact: true }).first()).toBeVisible();
      await expect(page.getByRole('status', { name: 'Loading page' })).toHaveCount(0);
      const sizes = await page.locator('.workspace-content').evaluate(el => ({ width: el.clientWidth, scroll: el.scrollWidth }));
      expect(sizes.scroll, name).toBeLessThanOrEqual(sizes.width + 1);
    }
  });
}

test('mobile menus, chat, dialogs and authentication remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('complementary', { name: 'Workspace navigation' })).not.toBeVisible();
  await page.getByRole('button', { name: 'Toggle search' }).click();
  await expect(page.getByRole('searchbox', { name: 'Search anything' })).toBeVisible();
  await page.getByRole('button', { name: 'Toggle search' }).click();
  await page.getByRole('button', { name: 'Add part', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Add Part to Inventory' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Messages', exact: true }).click();
  await page.getByRole('button', { name: 'Back to chats' }).click();
  await page.locator('.thread-list button').first().click();
  await expect(page.getByPlaceholder(/Type message/)).toBeVisible();
  await page.getByRole('button', { name: 'Profile menu' }).click();
  await expect(page.getByRole('region', { name: 'Profile card' })).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('heading', { name: 'Partner Sign In' })).toBeVisible();
  await page.getByRole('button', { name: /Create Business Account/ }).click();
  await expect(page.getByRole('heading', { name: 'Create Workspace' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('mobile secondary views fit a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: /Borrow & exchange/ }).click();
  await page.getByRole('button', { name: /Available to Borrow/ }).click();
  await expect(page.getByRole('button', { name: 'Request Borrow' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'New Exchange' }).click();
  await expect(page.getByRole('heading', { name: 'Create Borrow / Exchange Agreement' })).toBeVisible();
  const sizes = await page.locator('.workspace-content').evaluate(el => ({ width: el.clientWidth, scroll: el.scrollWidth }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.width + 1);
});

test('supplier comparisons fit a narrow phone and actions remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Find parts' }).click();
  const comparison = page.locator('.supplier-comparison').first();
  await expect(comparison).toBeVisible();
  const bounds = await comparison.boundingBox();
  for (const button of await comparison.getByRole('button').all()) {
    const box = await button.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(bounds.x);
    expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
  }
  await comparison.getByRole('button', { name: 'Chat' }).first().click();
  await expect(page.getByPlaceholder(/Type message/)).toBeVisible();
});

test('industrial map region and supplier filters work on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Industrial map' }).click();
  await page.getByLabel('Map region').selectOption('india');
  await expect(page.getByLabel('Map region')).toHaveValue('india');
  await page.getByLabel('Supplier type').selectOption({ index: 1 });
  await page.getByLabel('Map region').selectOption('hingna');
  await expect(page.getByLabel('Supplier type')).toHaveValue('All');
  const sizes = await page.locator('.workspace-content').evaluate(el => ({ width: el.clientWidth, scroll: el.scrollWidth }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.width + 1);
});

test('mobile navigation resets the content scroll and keeps the header above loading content', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await expect(page.getByPlaceholder('Filter SKU or part name...')).toBeVisible();
  const content = page.locator('.workspace-content');
  await content.evaluate(el => { el.scrollTop = el.scrollHeight; });
  expect(await content.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Industrial map' }).click();
  await expect(page.getByRole('heading', { name: 'Industrial map' })).toBeInViewport();
  expect(await content.evaluate(el => el.scrollTop)).toBe(0);
  await expect(page.getByRole('complementary', { name: 'Workspace navigation' })).not.toBeVisible();
  const header = page.locator('.workspace-header');
  const box = await header.boundingBox();
  expect(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('.workspace-header'),
    { x: box.x + 12, y: box.y + 12 })).toBe(true);
});

test('mobile sign in and sign up animate in both directions', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/login');
  await page.getByRole('button', { name: /Create Business Account/ }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByRole('heading', { name: 'Create Workspace' })).toBeVisible();
  await expect(page.locator('.sign-up-box')).toHaveCSS('animation-name', 'auth-mobile-sign-up');
  await page.getByRole('button', { name: /Already have a workspace\? Sign In/ }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Partner Sign In' })).toBeVisible();
  await expect(page.locator('.sign-in-box')).toHaveCSS('animation-name', 'auth-mobile-sign-in');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.sign-in-box')).toHaveCSS('animation-name', 'none');
});

test('mobile signup shows a readable two-step progress indicator', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/register');
  const progress = page.getByRole('progressbar', { name: 'Workspace setup' });
  await expect(progress).toHaveAttribute('aria-valuenow', '1');
  await expect(page.getByText('Step 1 of 2')).toBeVisible();
  await page.getByPlaceholder('Jash Chauhan').fill('Test User');
  await page.getByPlaceholder('+91 98230 00000').fill('9823000000');
  await page.getByPlaceholder('ops@company.in').fill('test@example.com');
  await page.getByPlaceholder('Min 6 chars').fill('testpass123');
  await page.getByPlaceholder('Vidarbha Tools').fill('Test Tools');
  await page.getByPlaceholder('Plant Head').fill('Manager');
  await page.getByRole('button', { name: 'Continue to Verification' }).click();
  await expect(page.getByRole('heading', { name: 'Verify & Onboard' })).toBeVisible();
  await expect(progress).toHaveAttribute('aria-valuenow', '2');
  await expect(page.getByText('Step 2 of 2')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
