import { expect, test } from '@playwright/test';

const SAMPLE_PUZZLE_81 =
  '530070000600195000098000060800060003400803001700020006060000280000419005000080079';

test.describe('v2 Phase 1 features', () => {
  test('loads shared puzzle from ?p= URL with zero scroll and cleans URL bar', async ({
    page,
  }) => {
    await page.goto(`./?p=${SAMPLE_PUZZLE_81}`);

    await expect(page.locator('[data-cell-index]')).toHaveCount(81);
    await expect(page.getByRole('status')).toContainText('已載入親友分享題目');

    // Query parameter should be stripped so reload doesn't wipe progress
    await expect(page).toHaveURL(/\/sweet-sudoku\/$/);

    const overflow = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    }));
    expect(overflow.scrollHeight).toBeLessThanOrEqual(overflow.innerHeight + 2);
  });

  test('shows invalid toast when ?p= parameter is invalid', async ({ page }) => {
    await page.goto('./?p=invalid-code');

    await expect(page.getByRole('heading', { name: /甜點數獨/ })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('分享連結無效');
    await expect(page).toHaveURL(/\/sweet-sudoku\/$/);
  });

  test('displays auto-finish pill on Naked-Single endgame and completes victory', async ({
    page,
  }) => {
    await page.goto('./');
    await page
      .getByRole('region', { name: '選擇難度開始新局' })
      .getByRole('button', { name: /簡單/ })
      .click();
    await expect(page.locator('[data-cell-index]')).toHaveCount(81);

    // Pause before editing localStorage so reload won't overwrite
    await page.locator('button[aria-label="暫停遊戲"]:visible').click();
    await expect(page.getByRole('dialog', { name: '遊戲暫停' })).toBeVisible();

    await page.evaluate(() => {
      const raw = localStorage.getItem('sweet-sudoku:v1:active-free');
      if (!raw) return;
      const snap = JSON.parse(raw) as {
        givens: number[];
        solution: number[];
        grid: number[];
      };
      const empties: number[] = [];
      for (let i = 0; i < 81; i++) {
        if (snap.givens[i] === 0) empties.push(i);
      }
      for (let k = 0; k < empties.length - 2; k++) {
        const idx = empties[k]!;
        snap.grid[idx] = snap.solution[idx]!;
      }
      localStorage.setItem('sweet-sudoku:v1:active-free', JSON.stringify(snap));
    });

    await page.reload();
    await page.locator('.resume-card').click();

    const autoFinishBtn = page.getByRole('button', { name: /一鍵收尾（剩 2 格）/ });
    await expect(autoFinishBtn).toBeVisible();

    // Confirm auto-finish pill does not cause vertical scroll or overlap the board
    const layoutCheck = await page.evaluate(() => {
      const boardRect = document.querySelector('.board-wrapper')?.getBoundingClientRect();
      const pillRect = document.querySelector('.autofinish-pill')?.getBoundingClientRect();
      const overlaps =
        boardRect && pillRect
          ? !(
              pillRect.right <= boardRect.left ||
              pillRect.left >= boardRect.right ||
              pillRect.bottom <= boardRect.top ||
              pillRect.top >= boardRect.bottom
            )
          : true;
      return {
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        overlaps,
      };
    });
    expect(layoutCheck.scrollHeight).toBeLessThanOrEqual(layoutCheck.innerHeight + 2);
    expect(layoutCheck.overlaps).toBe(false);

    await autoFinishBtn.click();

    const victoryDialog = page.getByRole('dialog', { name: '恭喜過關' });
    await expect(victoryDialog).toBeVisible();
    await expect(victoryDialog.getByRole('button', { name: /分享這題給親友/ })).toBeVisible();
  });

  test('persists v2 wake-lock and auto-finish toggles in Settings', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: '開啟設定' }).click();

    const dialog = page.getByRole('dialog', { name: '遊戲設定' });
    const autoFinishSwitch = dialog.getByRole('switch', { name: '尾盤一鍵收尾提示' });
    const wakeLockSwitch = dialog.getByRole('switch', { name: '對局保持螢幕常亮' });

    await expect(autoFinishSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(wakeLockSwitch).toHaveAttribute('aria-checked', 'false');

    await autoFinishSwitch.click();
    await wakeLockSwitch.click();

    await expect(autoFinishSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(wakeLockSwitch).toHaveAttribute('aria-checked', 'true');

    await page.reload();
    await page.getByRole('button', { name: '開啟設定' }).click();
    const reopened = page.getByRole('dialog', { name: '遊戲設定' });
    await expect(reopened.getByRole('switch', { name: '尾盤一鍵收尾提示' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await expect(reopened.getByRole('switch', { name: '對局保持螢幕常亮' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  test('supports small/medium/large board digit sizes and cerulean/magenta colors', async ({
    page,
  }) => {
    await page.goto('./');
    await page
      .getByRole('region', { name: '選擇難度開始新局' })
      .getByRole('button', { name: /簡單/ })
      .click();
    await expect(page.locator('[data-cell-index]')).toHaveCount(81);

    // Explicitly switch to Light theme for deterministic color assertions
    await page.locator('button[aria-label="設定"]:visible').click();
    const settingsDialog = page.getByRole('dialog', { name: '遊戲設定' });
    await settingsDialog.getByRole('button', { name: '奶油草莓' }).click();
    await settingsDialog.getByRole('button', { name: '關閉設定' }).click();

    const boardWrapper = page.locator('.board-wrapper');
    await expect(boardWrapper).toHaveAttribute('data-digit-size', 'large');

    const measureBoard = async () =>
      page.evaluate(() => {
        const wrapper = document.querySelector('.board-wrapper');
        const digit = document.querySelector('.cell-digit');
        return {
          boardWidth: wrapper ? wrapper.getBoundingClientRect().width : 0,
          fontSize: digit ? parseFloat(getComputedStyle(digit).fontSize) : 0,
          scrollHeight: document.documentElement.scrollHeight,
          innerHeight: window.innerHeight,
        };
      });

    const largeMetrics = await measureBoard();
    expect(largeMetrics.boardWidth).toBeGreaterThan(200);
    expect(largeMetrics.scrollHeight).toBeLessThanOrEqual(largeMetrics.innerHeight + 2);

    // Switch to 小
    await page.locator('button[aria-label="設定"]:visible').click();
    await settingsDialog
      .getByRole('group', { name: '九宮格數字大小選擇' })
      .getByRole('button', { name: '小', exact: true })
      .click();
    await settingsDialog.getByRole('button', { name: '關閉設定' }).click();
    await expect(boardWrapper).toHaveAttribute('data-digit-size', 'small');
    const smallMetrics = await measureBoard();
    expect(smallMetrics.fontSize).toBeLessThan(largeMetrics.fontSize);

    // Switch to 中
    await page.locator('button[aria-label="設定"]:visible').click();
    await settingsDialog
      .getByRole('group', { name: '九宮格數字大小選擇' })
      .getByRole('button', { name: '中', exact: true })
      .click();
    await settingsDialog.getByRole('button', { name: '關閉設定' }).click();
    await expect(boardWrapper).toHaveAttribute('data-digit-size', 'medium');
    const mediumMetrics = await measureBoard();
    expect(mediumMetrics.fontSize).toBeGreaterThan(smallMetrics.fontSize);
    expect(mediumMetrics.fontSize).toBeLessThan(largeMetrics.fontSize);

    // Check cerulean color for user-entered digit & magenta for conflicting digits
    const pair = await page.evaluate(() => {
      const nodes = Array.from(
        document.querySelectorAll('[data-cell-index][data-given="false"]'),
      );
      const byRow = new Map<number, number[]>();
      for (const el of nodes) {
        const idx = Number(el.getAttribute('data-cell-index'));
        const row = Math.floor(idx / 9);
        const list = byRow.get(row) ?? [];
        list.push(idx);
        byRow.set(row, list);
      }
      for (const list of byRow.values()) {
        if (list.length >= 2) return [list[0]!, list[1]!];
      }
      return null;
    });
    expect(pair).not.toBeNull();
    const [idx1, idx2] = pair!;

    const cell1 = page.locator(`[data-cell-index="${idx1}"]`);
    const cell2 = page.locator(`[data-cell-index="${idx2}"]`);
    // Find a digit that doesn't already exist in cell1's row/col/box so the first placement is clean
    const cleanDigit = await page.evaluate((targetIdx) => {
      const cells = Array.from({ length: 81 }, (_, i) => {
        const el = document.querySelector(`[data-cell-index="${i}"] .cell-digit`);
        return el ? Number(el.textContent) : 0;
      });
      const r = Math.floor(targetIdx / 9);
      const c = targetIdx % 9;
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      const used = new Set<number>();
      for (let k = 0; k < 9; k++) {
        used.add(cells[r * 9 + k] ?? 0);
        used.add(cells[k * 9 + c] ?? 0);
        used.add(cells[(br + Math.floor(k / 3)) * 9 + (bc + (k % 3))] ?? 0);
      }
      for (let d = 1; d <= 9; d++) {
        if (!used.has(d)) return d;
      }
      return 5;
    }, idx1);

    await cell1.click();
    await page.getByRole('button', { name: new RegExp(`^數字 ${cleanDigit}`) }).click();
    await expect(cell1).toHaveAttribute('data-conflict', 'false');
    await expect(cell1.locator('.cell-digit')).toHaveCSS('color', 'rgb(0, 119, 182)');

    // Place same digit in same row -> both turn magenta
    await cell2.click();
    await page.getByRole('button', { name: new RegExp(`^數字 ${cleanDigit}`) }).click();
    await expect(cell1).toHaveAttribute('data-conflict', 'true');
    await expect(cell2).toHaveAttribute('data-conflict', 'true');
    await expect(cell1.locator('.cell-digit')).toHaveCSS('color', 'rgb(194, 0, 120)');
    await expect(cell2.locator('.cell-digit')).toHaveCSS('color', 'rgb(194, 0, 120)');

    // Reload and verify digitSize 'medium' persisted
    await page.reload();
    await page.locator('.resume-card').click();
    await expect(page.locator('.board-wrapper')).toHaveAttribute('data-digit-size', 'medium');
  });
});
