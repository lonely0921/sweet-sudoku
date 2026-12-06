import { expect, test } from '@playwright/test';

test('supports daily calendar challenge, dessert album & stats, and mute persistence', async ({
  page,
}) => {
  await page.goto('./');

  // Toggle sound mute on HomeView and confirm it persists across reload
  const muteBtn = page.getByRole('button', { name: '靜音切換' });
  await expect(muteBtn).toHaveAttribute('aria-pressed', 'true');
  await muteBtn.click();
  await expect(muteBtn).toHaveAttribute('aria-pressed', 'false');

  await page.reload();
  await expect(page.getByRole('button', { name: '靜音切換' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  // Open Dessert Album & Stats modal
  await page.getByRole('button', { name: /甜點圖鑑/ }).click();
  const albumDialog = page.getByRole('dialog', { name: '甜點圖鑑與統計' });
  await expect(albumDialog).toBeVisible();
  await expect(albumDialog.getByText('收集進度：0 / 24')).toBeVisible();

  // Filter by Expert tier (shows 6 locked cards)
  await albumDialog.getByRole('button', { name: '專家', exact: true }).click();
  await expect(albumDialog.locator('.album-card')).toHaveCount(6);

  // Switch to Stats tab
  await albumDialog.getByRole('tab', { name: '遊戲統計' }).click();
  await expect(albumDialog.getByText('總完成局數')).toBeVisible();
  await albumDialog.getByRole('button', { name: '關閉圖鑑與統計' }).click();
  await expect(albumDialog).toBeHidden();

  // Open Daily Calendar modal and launch today's Daily Challenge
  await page.getByRole('button', { name: /每日月曆/ }).click();
  const dailyDialog = page.getByRole('dialog', { name: '每日甜點挑戰' });
  await expect(dailyDialog).toBeVisible();
  await expect(dailyDialog.getByText('目前連勝')).toBeVisible();

  await dailyDialog.getByRole('button', { name: '開始挑戰' }).click();
  await expect(dailyDialog).toBeHidden();

  // Daily board renders 81 cells with zero vertical scroll
  await expect(page.locator('[data-cell-index]')).toHaveCount(81);
  const overflow = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  expect(overflow.scrollHeight).toBeLessThanOrEqual(overflow.innerHeight + 2);
});
