import { expect, test } from '@playwright/test';

test('supports zero-scroll gameplay, notes, undo/redo, check errors, pause, and theme persistence', async ({
  page,
}) => {
  await page.goto('./');

  // Start an Easy game
  await page
    .getByRole('region', { name: '選擇難度開始新局' })
    .getByRole('button', { name: /簡單/ })
    .click();

  // Wait for 9x9 grid to render all 81 cells
  const cells = page.locator('[data-cell-index]');
  await expect(cells).toHaveCount(81);

  // Zero vertical page scroll on iPhone portrait, iPhone landscape, and iPad
  const overflow = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  expect(overflow.scrollHeight).toBeLessThanOrEqual(overflow.innerHeight + 2);

  // Select first empty (non-given) cell
  const emptyCell = page.locator('[data-cell-index][data-given="false"]').first();
  const cellIndex = await emptyCell.getAttribute('data-cell-index');
  expect(cellIndex).not.toBeNull();
  await emptyCell.click();

  // Fill digit 7 via NumberPad
  await page.getByRole('button', { name: /^數字 7/ }).click();
  await expect(emptyCell).toHaveText('7');

  // Undo clears the cell, Redo restores it
  await page.getByRole('button', { name: '復原' }).click();
  await expect(emptyCell).toHaveText('');
  await page.getByRole('button', { name: '重做' }).click();
  await expect(emptyCell).toHaveText('7');

  // Erase, switch to Notes mode, and add pencil mark 3
  await page.getByRole('button', { name: '擦除' }).click();
  await expect(emptyCell).toHaveText('');
  await page.getByRole('button', { name: '筆記' }).click();
  await page.getByRole('button', { name: /^數字 3/ }).click();
  await expect(emptyCell.locator('.note-item.is-active')).toHaveText(['3']);
  await page.getByRole('button', { name: '筆記' }).click();

  // Check Errors shows status toast
  await page.getByRole('button', { name: '檢查錯誤' }).click();
  await expect(page.getByRole('status')).toBeVisible();

  // Pause hides board digits behind overlay; Resume restores play
  await page.locator('button[aria-label="暫停遊戲"]:visible').click();
  const pauseDialog = page.getByRole('dialog', { name: '遊戲暫停' });
  await expect(pauseDialog).toBeVisible();
  await pauseDialog.getByRole('button', { name: '繼續遊玩' }).click();
  await expect(pauseDialog).toBeHidden();

  // Open Settings, switch to Dark theme (夜間可可), verify persistence across reload
  await page.locator('button[aria-label="設定"]:visible').click();
  await expect(page.getByRole('dialog', { name: '遊戲設定' })).toBeVisible();
  await page.getByRole('button', { name: '夜間可可' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: '關閉設定' }).click();

  // Reload and confirm dark theme + saved free-play resume card are preserved
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: /繼續 簡單/ })).toBeVisible();
});
