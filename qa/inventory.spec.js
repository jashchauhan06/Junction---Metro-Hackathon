import { test, expect } from '@playwright/test';

test('imports, adjusts and persists inventory', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await page.getByRole('heading', { name: 'Inventory', exact: true }).waitFor();
  await page.locator('input[type=file]').setInputFiles({ name: 'stock.csv', mimeType: 'text/csv', buffer: Buffer.from('SKU,Qty,Name,Category\nTEST-123,7,Test bearing,Bearings\n') });
  await page.getByRole('button', { name: 'Save 1 rows' }).click();
  await expect(page.getByText('TEST-123', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Increase TEST-123 quantity' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await expect(page.getByText('TEST-123', { exact: true })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'TEST-123' })).toContainText('8');
  await page.getByPlaceholder('Filter SKU or part name...').fill('TEST-123');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Public Match' }).click();
  await expect(page.getByRole('button', { name: 'Private Only' })).toBeVisible();
});

test('reads a printed register photo for review', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await page.getByRole('button', { name: 'Scan Register / Barcode' }).click();
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 180;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = 'white'; ctx.fillRect(0, 0, 900, 180);
    ctx.fillStyle = 'black'; ctx.font = 'bold 60px Arial'; ctx.fillText('BEARING123  7', 30, 100);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.getByRole('dialog').locator('input[type=file]').first().setInputFiles({ name: 'register.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') });
  await expect(page.locator('textarea')).toHaveValue(/BEARING123/, { timeout: 50000 });
  await page.getByRole('button', { name: 'Review rows' }).click();
  await expect(page.getByText('BEARING123', { exact: true })).toBeVisible();
});

test('decodes a barcode image and lets the user review quantity', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await page.getByRole('button', { name: 'Scan Register / Barcode' }).click();
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 180;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = 'white'; ctx.fillRect(0, 0, 600, 180);
    ctx.fillStyle = 'black'; let x = 40;
    for (const pattern of [0x094, 0x109, 0x121, 0x094]) {
      for (let i = 8; i >= 0; i--) {
        const width = pattern & (1 << i) ? 9 : 3;
        if (i % 2 === 0) ctx.fillRect(x, 20, width, 140);
        x += width;
      }
      x += 3;
    }
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.getByRole('dialog').locator('input[type=file]').nth(1).setInputFiles({ name: 'barcode.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') });
  await expect(page.locator('textarea')).toHaveValue('A1, 1');
  await page.getByRole('button', { name: 'Review rows' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Quantity for A1' })).toHaveValue('1');
});

test('imports an Excel workbook and adds a part manually', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles('qa/fixtures/stock.xlsx');
  await page.getByRole('button', { name: 'Save 1 rows' }).click();
  await expect(page.getByText('EXCEL-123', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Add Part', exact: true }).last().click();
  await page.getByPlaceholder('e.g. SKF 6305-2RS').fill('MANUAL-123');
  await page.getByRole('button', { name: 'Save to Stock' }).click();
  await expect(page.getByText('MANUAL-123', { exact: true })).toBeVisible();
});

test('public stock is visible to another local workspace and private stock is hidden', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'stock.csv', mimeType: 'text/csv', buffer: Buffer.from('SKU,Qty\nPUBLIC-TEST-42,3') });
  await page.getByRole('button', { name: 'Save 1 rows' }).click();
  await page.getByRole('button', { name: /Vidarbha Tools Hingna MIDC/ }).click();
  await page.getByRole('button', { name: /Vidarbha CNC Unit II/ }).click();
  await page.getByRole('button', { name: 'Find parts' }).click();
  await page.getByPlaceholder(/Search by part name, SKU/).fill('PUBLIC-TEST-42');
  await expect(page.getByText(/PUBLIC-TEST-42 ·/)).toBeVisible();
  await page.getByRole('button', { name: /Vidarbha CNC Unit II Butibori MIDC/ }).click();
  await page.getByRole('button', { name: /Vidarbha Tools Hingna MIDC/ }).click();
  await page.getByRole('button', { name: 'Inventory', exact: true }).click();
  await page.getByPlaceholder('Filter SKU or part name...').fill('PUBLIC-TEST-42');
  await page.getByRole('button', { name: 'Public Match' }).click();
  await page.getByRole('button', { name: /Vidarbha Tools Hingna MIDC/ }).click();
  await page.getByRole('button', { name: /Vidarbha CNC Unit II/ }).click();
  await page.getByRole('button', { name: 'Find parts' }).click();
  await page.getByPlaceholder(/Search by part name, SKU/).fill('PUBLIC-TEST-42');
  await expect(page.getByText('No matching parts found')).toBeVisible();
});
