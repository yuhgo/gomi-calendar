import { describe, it, expect } from "vitest";
import type { GarbageType, GarbageSchedule } from "./garbage";

describe("GarbageType 型", () => {
  it("型に準拠したオブジェクトを作成でき、全プロパティが正しく保持される", () => {
    // Arrange
    const input = {
      id: "type-001",
      regionId: "region-001",
      name: "燃えるごみ",
      color: "#FF5733",
    };

    // Act
    const garbageType: GarbageType = input;

    // Assert
    expect(garbageType.id).toBe("type-001");
    expect(garbageType.regionId).toBe("region-001");
    expect(garbageType.name).toBe("燃えるごみ");
    expect(garbageType.color).toBe("#FF5733");
  });
});

describe("GarbageSchedule 型", () => {
  it("型に準拠したオブジェクトを作成でき、全プロパティが正しく保持される", () => {
    // Arrange
    const input = {
      id: "schedule-001",
      regionId: "region-001",
      garbageTypeId: "type-001",
      date: "2026-04-11",
    };

    // Act
    const schedule: GarbageSchedule = input;

    // Assert
    expect(schedule.id).toBe("schedule-001");
    expect(schedule.regionId).toBe("region-001");
    expect(schedule.garbageTypeId).toBe("type-001");
    expect(schedule.date).toBe("2026-04-11");
  });

  it("date フィールドが YYYY-MM-DD 形式の文字列である", () => {
    // Arrange
    const schedule: GarbageSchedule = {
      id: "schedule-002",
      regionId: "region-001",
      garbageTypeId: "type-002",
      date: "2026-04-11",
    };
    const yyyyMmDdPattern = /^\d{4}-\d{2}-\d{2}$/;

    // Act
    const isValidFormat = yyyyMmDdPattern.test(schedule.date);

    // Assert
    expect(isValidFormat).toBe(true);
  });
});
