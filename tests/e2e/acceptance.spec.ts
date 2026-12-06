import { expect, test } from '@playwright/test';

test.describe('Phase 5 full acceptance flows', () => {
  test('supports locked-digit fast fill and live rule conflict highlight', async ({ page }) => {
    await page.goto('./');
    await page
      .getByRole('region', { name: '選擇難度開始新局' })
      .getByRole('button', { name: /簡單/ })
      .click();
    await expect(page.locator('[data-cell-index]')).toHaveCount(81);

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

    // Lock digit 5 via lock button -> digit tap
    await page.getByRole('button', { name: /鎖定連填/ }).click();
    await page.getByRole('button', { name: /^數字 5/ }).click();
    const lockedBtn = page.getByRole('button', { name: /鎖定 5/ });
    await expect(lockedBtn).toHaveAttribute('aria-pressed', 'true');

    // Stamp digit 5 into two cells in the same row -> triggers rule conflict on both
    const cell1 = page.locator(`[data-cell-index="${idx1}"]`);
    const cell2 = page.locator(`[data-cell-index="${idx2}"]`);
    await cell1.click();
    await cell2.click();

    await expect(cell1).toHaveText('5');
    await expect(cell2).toHaveText('5');
    await expect(cell1).toHaveAttribute('data-conflict', 'true');
    await expect(cell2).toHaveAttribute('data-conflict', 'true');

    // Unlock fast-fill mode
    await lockedBtn.click();
    await expect(page.getByRole('button', { name: /鎖定連填/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('auto-clears peer pencil marks on placement and restores them atomically on Undo', async ({
    page,
  }) => {
    await page.goto('./');
    await page
      .getByRole('region', { name: '選擇難度開始新局' })
      .getByRole('button', { name: /簡單/ })
      .click();
    await expect(page.locator('[data-cell-index]')).toHaveCount(81);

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
    const [targetIdx, peerIdx] = pair!;

    const targetCell = page.locator(`[data-cell-index="${targetIdx}"]`);
    const peerCell = page.locator(`[data-cell-index="${peerIdx}"]`);

    // Add note 8 to peerCell
    await page.getByRole('button', { name: '筆記' }).click();
    await peerCell.click();
    await page.getByRole('button', { name: /^數字 8/ }).click();
    await expect(peerCell.locator('.note-item.is-active')).toHaveText(['8']);

    // Turn off notes mode and place 8 on targetCell -> auto-clears note 8 from peerCell
    await page.getByRole('button', { name: '筆記' }).click();
    await targetCell.click();
    await page.getByRole('button', { name: /^數字 8/ }).click();

    await expect(targetCell).toHaveText('8');
    await expect(peerCell.locator('.note-item.is-active')).toHaveCount(0);

    // Undo restores both empty targetCell and note 8 on peerCell atomically
    await page.getByRole('button', { name: '復原' }).click();
    await expect(targetCell).toHaveText('');
    await expect(peerCell.locator('.note-item.is-active')).toHaveText(['8']);
  });

  test('isolates free play and daily challenge save slots cleanly', async ({ page }) => {
    await page.goto('./');
    await page
      .getByRole('region', { name: '選擇難度開始新局' })
      .getByRole('button', { name: /簡單/ })
      .click();
    await expect(page.locator('[data-cell-index]')).toHaveCount(81);

    const freeEmpty = page.locator('[data-cell-index][data-given="false"]').first();
    const freeIdx = await freeEmpty.getAttribute('data-cell-index');
    expect(freeIdx).not.toBeNull();

    await freeEmpty.click();
    await page.getByRole('button', { name: /^數字 4/ }).click();
    await expect(freeEmpty).toHaveText('4');

    // Return home and start Daily Challenge
    await page.locator('button[aria-label="返回首頁"]:visible').click();
    await page.locator('.daily-card').click();
    await expect(page.locator('[data-cell-index]')).toHaveCount(81);

    const dailyEmpty = page.locator('[data-cell-index][data-given="false"]').first();
    await dailyEmpty.click();
    await page.getByRole('button', { name: /^數字 9/ }).click();
    await expect(dailyEmpty).toHaveText('9');

    // Return home and resume Free Play -> original Free Play move is intact
    await page.locator('button[aria-label="返回首頁"]:visible').click();
    await page.locator('.resume-card').click();
    await expect(page.locator(`[data-cell-index="${freeIdx}"]`)).toHaveText('4');
  });

  test('completes puzzle, shows victory celebration, unlocks dessert in album, and records stats', async ({
    page,
  }) => {
    await page.goto('./');
    await page
      .getByRole('region', { name: '選擇難度開始新局' })
      .getByRole('button', { name: /簡單/ })
      .click();
    await expect(page.locator('[data-cell-index]')).toHaveCount(81);

    // Pause first so pagehide during reload won't overwrite the test's localStorage edit
    await page.locator('button[aria-label="暫停遊戲"]:visible').click();
    await expect(page.getByRole('dialog', { name: '遊戲暫停' })).toBeVisible();

    // Pre-fill all empty cells except the very last one via saved snapshot
    const finalMove = await page.evaluate(() => {
      const raw = localStorage.getItem('sweet-sudoku:v1:active-free');
      if (!raw) return null;
      const snap = JSON.parse(raw) as {
        givens: number[];
        solution: number[];
        grid: number[];
      };
      const empties: number[] = [];
      for (let i = 0; i < 81; i++) {
        if (snap.givens[i] === 0) empties.push(i);
      }
      if (empties.length === 0) return null;
      const lastIdx = empties[empties.length - 1]!;
      for (let k = 0; k < empties.length - 1; k++) {
        const idx = empties[k]!;
        snap.grid[idx] = snap.solution[idx]!;
      }
      localStorage.setItem('sweet-sudoku:v1:active-free', JSON.stringify(snap));
      return { lastIdx, winDigit: snap.solution[lastIdx]! };
    });
    expect(finalMove).not.toBeNull();
    const { lastIdx, winDigit } = finalMove!;

    // Reload, resume, and place the final winning digit
    await page.reload();
    await page.locator('.resume-card').click();
    await expect(page.locator('[data-cell-index]')).toHaveCount(81);

    await page.locator(`[data-cell-index="${lastIdx}"]`).click();
    await page.getByRole('button', { name: new RegExp(`^數字 ${winDigit}`) }).click();

    // Verify VictoryModal & newly unlocked dessert
    const victoryDialog = page.getByRole('dialog', { name: '恭喜過關' });
    await expect(victoryDialog).toBeVisible();
    await expect(victoryDialog.getByText('解鎖新甜點 ✨')).toBeVisible();
    await expect(victoryDialog.locator('.dessert-icon')).toBeVisible();

    // Navigate to Dessert Album & Stats
    await victoryDialog.getByRole('button', { name: '查看甜點圖鑑' }).click();
    const albumDialog = page.getByRole('dialog', { name: '甜點圖鑑與統計' });
    await expect(albumDialog).toBeVisible();
    await expect(albumDialog.getByText('收集進度：1 / 24')).toBeVisible();

    // Inspect unlocked dessert card spotlight
    await albumDialog.locator('.album-card.is-unlocked').click();
    await expect(albumDialog.locator('.dessert-spotlight')).toBeVisible();

    // Verify Stats tab shows 1 completed game
    await albumDialog.getByRole('tab', { name: '遊戲統計' }).click();
    await expect(
      albumDialog
        .locator('.stat-box')
        .filter({ hasText: '總完成局數' })
        .locator('.stat-value'),
    ).toHaveText('1');
  });
});
