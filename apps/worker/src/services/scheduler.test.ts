import {
  buildNotificationMessage,
  toJstDateString,
  formatDateJp,
  type RegionSchedule,
} from "./scheduler";

describe("toJstDateString", () => {
  it("UTC の日付を JST の YYYY-MM-DD に変換できる", () => {
    // Arrange: UTC 2025-01-15T15:00:00Z は JST 2025-01-16T00:00:00+09:00
    const utcDate = new Date("2025-01-15T15:00:00Z");

    // Act
    const result = toJstDateString(utcDate);

    // Assert
    expect(result).toBe("2025-01-16");
  });

  it("JST 日付境界直前の UTC 時刻は前日の JST 日付になる", () => {
    // Arrange: UTC 2025-01-15T14:59:59Z は JST 2025-01-15T23:59:59+09:00
    const utcDate = new Date("2025-01-15T14:59:59Z");

    // Act
    const result = toJstDateString(utcDate);

    // Assert
    expect(result).toBe("2025-01-15");
  });
});

describe("formatDateJp", () => {
  it("日付を「M/D (曜日)」形式に変換できる", () => {
    // Arrange: 2025-01-15 は水曜日
    const dateStr = "2025-01-15";

    // Act
    const result = formatDateJp(dateStr);

    // Assert
    expect(result).toBe("1/15 (水)");
  });

  it("月またぎの日付も正しく変換できる", () => {
    // Arrange: 2025-03-01 は土曜日
    const dateStr = "2025-03-01";

    // Act
    const result = formatDateJp(dateStr);

    // Assert
    expect(result).toBe("3/1 (土)");
  });
});

describe("buildNotificationMessage", () => {
  it("1地区: 明日と明後日にごみ収集がある場合、収集種別を含むメッセージを返す", () => {
    // Arrange
    const tomorrowDate = "2025-01-15";
    const dayAfterDate = "2025-01-16";
    const regionSchedules: RegionSchedule[] = [
      {
        regionName: "豊川地区",
        calendarUrl: "https://example.com/calendar.pdf",
        tomorrowSchedules: [
          { date: "2025-01-15", name: "燃えるごみ", color: "#FF0000" },
          { date: "2025-01-15", name: "プラスチック", color: "#0000FF" },
        ],
        dayAfterSchedules: [{ date: "2025-01-16", name: "缶・びん", color: "#00FF00" }],
      },
    ];

    // Act
    const result = buildNotificationMessage(tomorrowDate, dayAfterDate, regionSchedules);

    // Assert
    expect(result.title).toBe("ごみ出し情報");
    expect(result.body).toContain("燃えるごみ、プラスチック");
    expect(result.body).toContain("缶・びん");
    expect(result.body).toContain("明日");
    expect(result.body).toContain("明後日");
    // 1地区の場合は【地区名】ヘッダーなし
    expect(result.body).not.toContain("【");
    expect(result.calendarPdfUrl).toBe("https://example.com/calendar.pdf");
  });

  it("1地区: ごみ収集がない場合、「ごみ収集はありません」を含むメッセージを返す", () => {
    // Arrange
    const tomorrowDate = "2025-01-15";
    const dayAfterDate = "2025-01-16";
    const regionSchedules: RegionSchedule[] = [
      {
        regionName: "豊川地区",
        calendarUrl: "https://example.com/calendar.pdf",
        tomorrowSchedules: [],
        dayAfterSchedules: [],
      },
    ];

    // Act
    const result = buildNotificationMessage(tomorrowDate, dayAfterDate, regionSchedules);

    // Assert
    expect(result.title).toBe("ごみ出し情報");
    expect(result.body).toContain("明日 1/15 (水): ごみ収集はありません");
    expect(result.body).toContain("明後日 1/16 (木): ごみ収集はありません");
    expect(result.calendarPdfUrl).toBe("https://example.com/calendar.pdf");
  });

  it("2地区: 各地区の【地区名】セクション付きメッセージを返す", () => {
    // Arrange
    const tomorrowDate = "2026-04-12";
    const dayAfterDate = "2026-04-13";
    const regionSchedules: RegionSchedule[] = [
      {
        regionName: "豊川地区",
        calendarUrl: "https://example.com/toyokawa.pdf",
        tomorrowSchedules: [
          { date: "2026-04-12", name: "燃えるごみ", color: "#FF0000" },
          { date: "2026-04-12", name: "紙・布類", color: "#0000FF" },
        ],
        dayAfterSchedules: [],
      },
      {
        regionName: "新玉地区",
        calendarUrl: "https://example.com/aratama.pdf",
        tomorrowSchedules: [{ date: "2026-04-12", name: "燃えるごみ", color: "#FF0000" }],
        dayAfterSchedules: [],
      },
    ];

    // Act
    const result = buildNotificationMessage(tomorrowDate, dayAfterDate, regionSchedules);

    // Assert
    expect(result.title).toBe("ごみ出し情報");
    expect(result.body).toContain("【豊川地区】");
    expect(result.body).toContain("【新玉地区】");
    expect(result.body).toContain("燃えるごみ、紙・布類");
    expect(result.body).toContain("ごみ収集はありません");
    // 最初の地区の calendarUrl が使われる
    expect(result.calendarPdfUrl).toBe("https://example.com/toyokawa.pdf");
  });
});
