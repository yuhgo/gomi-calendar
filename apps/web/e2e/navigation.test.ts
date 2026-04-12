import { test, expect } from '@playwright/test'

test.describe('ヘッダー', () => {
  test.beforeEach(async ({ page }) => {
    // Arrange
    await page.goto('/')
  })

  test('ロゴとブランド名が表示される', async ({ page }) => {
    // Assert
    await expect(page.getByText('🗑')).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'ごみカレンダー', level: 1 }),
    ).toBeVisible()
  })

  test('ホームとカレンダーのナビリンクが表示される', async ({ page }) => {
    // Assert
    await expect(page.getByRole('link', { name: 'ホーム' })).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'カレンダー', exact: true }),
    ).toBeVisible()
  })

  test('ホームページではホームリンクがアクティブ状態になる', async ({ page }) => {
    // Assert
    const homeLink = page.getByRole('link', { name: 'ホーム' })
    await expect(homeLink).toHaveClass(/active/)
  })

  test('カレンダーページではカレンダーリンクがアクティブ状態になる', async ({
    page,
  }) => {
    // Act
    await page.goto('/calendar')

    // Assert
    const calendarLink = page.getByRole('link', {
      name: 'カレンダー',
      exact: true,
    })
    await expect(calendarLink).toHaveClass(/active/)
  })

  test('ロゴをクリックするとホームに遷移する', async ({ page }) => {
    // Arrange
    await page.goto('/calendar')

    // Act
    await page
      .getByRole('heading', { name: 'ごみカレンダー', level: 1 })
      .getByRole('link')
      .click()

    // Assert
    await expect(page).toHaveURL('/')
  })
})

test.describe('フッター', () => {
  test('フッターテキストが表示される', async ({ page }) => {
    // Arrange
    await page.goto('/')

    // Assert
    await expect(page.getByText('小田原市ごみカレンダー')).toBeVisible()
  })

  test('カレンダーページでもフッターが表示される', async ({ page }) => {
    // Arrange
    await page.goto('/calendar')

    // Assert
    await expect(page.getByText('小田原市ごみカレンダー')).toBeVisible()
  })
})

test.describe('ページ遷移', () => {
  test('ホームからカレンダーに遷移できる', async ({ page }) => {
    // Arrange
    await page.goto('/')

    // Act
    await page
      .getByRole('link', { name: 'カレンダー', exact: true })
      .click()

    // Assert
    await expect(page).toHaveURL('/calendar')
    await expect(
      page.getByRole('heading', { name: 'カレンダー', exact: true }),
    ).toBeVisible()
  })

  test('カレンダーからホームに遷移できる', async ({ page }) => {
    // Arrange
    await page.goto('/calendar')

    // Act
    await page.getByRole('link', { name: 'ホーム' }).click()

    // Assert
    await expect(page).toHaveURL('/')
    await expect(
      page.getByRole('heading', { name: 'ごみ出し情報' }),
    ).toBeVisible()
  })

  test('ナビリンクのクリックで正しいページに遷移し、ヘッダーが維持される', async ({
    page,
  }) => {
    // Arrange
    await page.goto('/')

    // Act — カレンダーリンクをクリック
    await page
      .getByRole('link', { name: 'カレンダー', exact: true })
      .click()

    // Assert — URLが変わり、ヘッダーが維持される（リロードなしの遷移）
    await expect(page).toHaveURL('/calendar')
    await expect(
      page.getByRole('heading', { name: 'カレンダー', exact: true }),
    ).toBeVisible()
    // ヘッダーが引き続き表示されている
    await expect(
      page.getByRole('heading', { name: 'ごみカレンダー', level: 1 }),
    ).toBeVisible()
  })

  test('存在しないURLにアクセスしてもクラッシュしない', async ({ page }) => {
    // Act
    const response = await page.goto('/nonexistent-page')

    // Assert — 何らかのレスポンスが返る（クラッシュしない）
    expect(response).not.toBeNull()
  })
})

test.describe('レスポンシブレイアウト', () => {
  test('コンテンツが最大幅3xlに制限される', async ({ page }) => {
    // Arrange
    await page.goto('/')

    // Assert
    const main = page.locator('main')
    await expect(main).toHaveClass(/max-w-3xl/)
  })

  test('ヘッダーがスティッキー配置される', async ({ page }) => {
    // Arrange
    await page.goto('/')

    // Assert
    const header = page.locator('header')
    await expect(header).toHaveClass(/sticky/)
    await expect(header).toHaveClass(/top-0/)
  })
})
