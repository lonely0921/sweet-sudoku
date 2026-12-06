import { expect, test } from '@playwright/test';

test('renders Sweet Sudoku home page with all 4 difficulty modes', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /甜點數獨/ })).toBeVisible();
  const difficultySection = page.getByRole('region', { name: '選擇難度開始新局' });
  await expect(difficultySection.getByRole('button', { name: /簡單/ })).toBeVisible();
  await expect(difficultySection.getByRole('button', { name: /普通/ })).toBeVisible();
  await expect(difficultySection.getByRole('button', { name: /困難/ })).toBeVisible();
  await expect(difficultySection.getByRole('button', { name: /專家/ })).toBeVisible();
});
