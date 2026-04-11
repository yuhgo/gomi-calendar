import { toDateString, formatDateJp, addDays } from '#/lib/date'

describe('toDateString', () => {
  it('日付を YYYY-MM-DD 形式に変換できる', () => {
    // Arrange
    const date = new Date(2025, 3, 11) // 2025-04-11

    // Act
    const result = toDateString(date)

    // Assert
    expect(result).toBe('2025-04-11')
  })

  it('月・日が1桁の場合ゼロ埋めされる', () => {
    // Arrange
    const date = new Date(2025, 0, 5) // 2025-01-05

    // Act
    const result = toDateString(date)

    // Assert
    expect(result).toBe('2025-01-05')
  })
})

describe('formatDateJp', () => {
  it('日付を「M/D (曜日)」形式に変換できる', () => {
    // Arrange
    const dateStr = '2025-04-11' // 金曜日

    // Act
    const result = formatDateJp(dateStr)

    // Assert
    expect(result).toBe('4/11 (金)')
  })
})

describe('addDays', () => {
  it('指定日数を加算した日付を返す', () => {
    // Arrange
    const base = new Date(2025, 3, 10) // 2025-04-10

    // Act
    const result = addDays(base, 3)

    // Assert
    expect(toDateString(result)).toBe('2025-04-13')
  })

  it('元の日付が変更されない（イミュータビリティ）', () => {
    // Arrange
    const base = new Date(2025, 3, 10) // 2025-04-10
    const originalTime = base.getTime()

    // Act
    addDays(base, 5)

    // Assert
    expect(base.getTime()).toBe(originalTime)
  })
})
