import { test, expect } from '@playwright/test'

test.describe('ホームページ', () => {
  test('ページタイトルが正しく表示される', async ({ page }) => {
    // Arrange
    // （特になし — baseURL は playwright.config.ts で設定済み）

    // Act
    await page.goto('/')

    // Assert
    await expect(page).toHaveTitle('ごみカレンダー')
  })

  test('ごみ出し情報の見出しが表示される', async ({ page }) => {
    // Arrange
    // （特になし）

    // Act
    await page.goto('/')

    // Assert
    await expect(page.getByRole('heading', { name: 'ごみ出し情報' })).toBeVisible()
  })
})
