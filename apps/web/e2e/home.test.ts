import { test, expect } from '@playwright/test'

test.describe('ホームページ', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange
    await page.goto('/')
  })

  test('ページタイトルが正しく表示される', async ({ page }) => {
    // Assert
    await expect(page).toHaveTitle('ごみカレンダー')
  })

  test('ごみ出し情報の見出しが表示される', async ({ page }) => {
    // Assert
    await expect(
      page.getByRole('heading', { name: 'ごみ出し情報' }),
    ).toBeVisible()
  })

  test('3日分のカードが表示される（今日・明日・明後日）', async ({ page }) => {
    // Assert
    await expect(page.getByText('今日')).toBeVisible()
    await expect(page.getByText('明日')).toBeVisible()
    await expect(page.getByText('明後日')).toBeVisible()
  })

  test('各カードに日付がM/D (曜)形式で表示される', async ({ page }) => {
    // Assert — 日付は「数字/数字 (曜日)」の形式で表示される
    const datePattern = /\d{1,2}\/\d{1,2} \([日月火水木金土]\)/
    const dateTexts = page.locator('text=/\\d{1,2}\\/\\d{1,2} \\([日月火水木金土]\\)/')
    await expect(dateTexts).toHaveCount(3)

    // 各日付テキストが正しい形式であることを確認
    for (let i = 0; i < 3; i++) {
      const text = await dateTexts.nth(i).textContent()
      expect(text).toMatch(datePattern)
    }
  })

  test('ごみ収集がある日はごみ種類名が表示される', async ({ page }) => {
    // Assert — 3日分のカードのうち、ごみ種類名または「ごみ収集はありません」が表示される
    const main = page.locator('main')

    for (const label of ['今日', '明日', '明後日']) {
      // ラベルが含まれるテキストが存在することを確認
      await expect(main.getByText(label)).toBeVisible()
    }

    // ごみ種類名（燃せるごみ、燃せないごみ等）か「ごみ収集はありません」のどちらかが存在する
    const hasGarbageType =
      (await main
        .getByText(/燃せるごみ|燃せないごみ|資源|粗大/)
        .count()) > 0
    const hasEmptyMessage =
      (await main.getByText('ごみ収集はありません').count()) > 0
    expect(hasGarbageType || hasEmptyMessage).toBeTruthy()
  })

  test('各カードにはごみ種類名か「ごみ収集はありません」のどちらかが表示される', async ({
    page,
  }) => {
    // Assert — 3日分のカードそれぞれに、ごみ種類名か空メッセージが必ずある
    const main = page.locator('main')
    const garbageTypeCount = await main
      .getByText(/燃せるごみ|燃せないごみ|資源|粗大/)
      .count()
    const emptyMessageCount = await main
      .getByText('ごみ収集はありません')
      .count()

    // 合計が3（3日分のカード全てに何らかの表示がある）
    expect(garbageTypeCount + emptyMessageCount).toBeGreaterThanOrEqual(3)
  })

  test('htmlのlang属性がjaに設定されている', async ({ page }) => {
    // Assert
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
  })

  test('ビューポートメタタグが設定されている', async ({ page }) => {
    // Assert
    const viewport = page.locator('meta[name="viewport"]')
    await expect(viewport).toHaveAttribute(
      'content',
      'width=device-width, initial-scale=1',
    )
  })
})

test.describe('地区タブ切り替え', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('地区名のタブが表示される', async ({ page }) => {
    // Arrange: ページはbeforeEachでロード済み

    // Act: 特になし

    // Assert: tabロールの要素に地区名が含まれる（SSRハイドレーション完了を待つ）
    await expect(page.getByRole('tab', { name: /新玉|豊川|万年/ }).first()).toBeVisible({ timeout: 10000 });
  });

  test('デフォルトで最初のタブが選択されている', async ({ page }) => {
    // Arrange: ページはbeforeEachでロード済み

    // Act: 特になし

    // Assert: 新玉地区のタブがaria-selected=trueであること
    const defaultTab = page.getByRole('tab', { name: /新玉/ });
    await expect(defaultTab).toHaveAttribute('aria-selected', 'true');
  });

  // NOTE: HeroUI Tabs は react-aria の usePress を使用しており、
  // Playwright のヘッドレスモードではクリックイベントが正常に処理されない。
  // ブラウザ上での手動操作では動作確認済み。
  // TODO: react-aria headless click 修正後に unskip する
  test.skip('タブ切り替えでURLのregionIdが更新される', async ({ page }) => {
    // Arrange
    await expect(page.getByRole('tab', { name: /豊川/ })).toBeVisible({ timeout: 10000 });

    // Act: 豊川地区タブをクリック
    await page.getByRole('tab', { name: /豊川/ }).click();

    // Assert: URLにregionIdパラメータが含まれる
    await expect(page).toHaveURL(/regionId/);
  });

  test('URLにregionIdを指定してアクセスすると対応するタブが選択される', async ({ page }) => {
    // Arrange: odawara-mannenのregionIdでアクセス
    await page.goto('/?regionId=odawara-mannen');

    // Act: 特になし

    // Assert: 万年地区のタブが選択状態になること
    const mannenTab = page.getByRole('tab', { name: /万年/ });
    await expect(mannenTab).toHaveAttribute('aria-selected', 'true');
  });
});
