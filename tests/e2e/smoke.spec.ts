import { expect, test } from '@playwright/test';

test('renders Sweet Sudoku Phase 0 hello page', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /甜點數獨/ })).toBeVisible();
});
