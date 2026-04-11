import {
  buildNotificationMessage,
  toJstDateString,
  formatDateJp,
} from "./scheduler"

interface ScheduleRow {
  date: string
  name: string
  color: string
}

describe("toJstDateString", () => {
  it("UTC の日付を JST の YYYY-MM-DD に変換できる", () => {
    // Arrange: UTC 2025-01-15T15:00:00Z は JST 2025-01-16T00:00:00+09:00
    const utcDate = new Date("2025-01-15T15:00:00Z")

    // Act
    const result = toJstDateString(utcDate)

    // Assert
    expect(result).toBe("2025-01-16")
  })

  it("JST 日付境界直前の UTC 時刻は前日の JST 日付になる", () => {
    // Arrange: UTC 2025-01-15T14:59:59Z は JST 2025-01-15T23:59:59+09:00
    const utcDate = new Date("2025-01-15T14:59:59Z")

    // Act
    const result = toJstDateString(utcDate)

    // Assert
    expect(result).toBe("2025-01-15")
  })
})

describe("formatDateJp", () => {
  it("日付を「M/D (曜日)」形式に変換できる", () => {
    // Arrange: 2025-01-15 は水曜日
    const dateStr = "2025-01-15"

    // Act
    const result = formatDateJp(dateStr)

    // Assert
    expect(result).toBe("1/15 (水)")
  })

  it("月またぎの日付も正しく変換できる", () => {
    // Arrange: 2025-03-01 は土曜日
    const dateStr = "2025-03-01"

    // Act
    const result = formatDateJp(dateStr)

    // Assert
    expect(result).toBe("3/1 (土)")
  })
})

describe("buildNotificationMessage", () => {
  it("明日と明後日にごみ収集がある場合、それぞれの収集種別を含むメッセージを返す", () => {
    // Arrange
    const tomorrowDate = "2025-01-15"
    const dayAfterDate = "2025-01-16"
    const tomorrowSchedules: ScheduleRow[] = [
      { date: "2025-01-15", name: "燃えるごみ", color: "#FF0000" },
      { date: "2025-01-15", name: "プラスチック", color: "#0000FF" },
    ]
    const dayAfterSchedules: ScheduleRow[] = [
      { date: "2025-01-16", name: "缶・びん", color: "#00FF00" },
    ]
    const calendarUrl = "https://example.com/calendar.pdf"

    // Act
    const result = buildNotificationMessage(
      tomorrowDate,
      dayAfterDate,
      tomorrowSchedules,
      dayAfterSchedules,
      calendarUrl,
    )

    // Assert
    expect(result.title).toBe("ごみ出し情報")
    expect(result.body).toContain("燃えるごみ、プラスチック")
    expect(result.body).toContain("缶・びん")
    expect(result.body).toContain("明日")
    expect(result.body).toContain("明後日")
    expect(result.calendarPdfUrl).toBe(calendarUrl)
  })

  it("ごみ収集がない場合、「ごみ収集はありません」を含むメッセージを返す", () => {
    // Arrange
    const tomorrowDate = "2025-01-15"
    const dayAfterDate = "2025-01-16"
    const tomorrowSchedules: ScheduleRow[] = []
    const dayAfterSchedules: ScheduleRow[] = []
    const calendarUrl = "https://example.com/calendar.pdf"

    // Act
    const result = buildNotificationMessage(
      tomorrowDate,
      dayAfterDate,
      tomorrowSchedules,
      dayAfterSchedules,
      calendarUrl,
    )

    // Assert
    expect(result.title).toBe("ごみ出し情報")
    expect(result.body).toContain("明日 1/15 (水): ごみ収集はありません")
    expect(result.body).toContain("明後日 1/16 (木): ごみ収集はありません")
    expect(result.calendarPdfUrl).toBe(calendarUrl)
  })
})
