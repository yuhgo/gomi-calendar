import { describe, it, expect, vi } from "vitest";
import { app } from "./index";

// D1 モックヘルパー
function createMockDB(handlers: {
  all?: (query: string, ...params: unknown[]) => unknown;
  first?: (query: string, ...params: unknown[]) => unknown;
  run?: (query: string, ...params: unknown[]) => unknown;
}) {
  return {
    prepare: vi.fn((query: string) => {
      let boundParams: unknown[] = [];
      return {
        bind: vi.fn((...params: unknown[]) => {
          boundParams = params;
          return {
            all: vi.fn(() =>
              Promise.resolve({ results: handlers.all?.(query, ...boundParams) ?? [] }),
            ),
            first: vi.fn(() => Promise.resolve(handlers.first?.(query, ...boundParams) ?? null)),
            run: vi.fn(() =>
              Promise.resolve({ meta: { changes: handlers.run?.(query, ...boundParams) ?? 0 } }),
            ),
          };
        }),
        all: vi.fn(() => Promise.resolve({ results: handlers.all?.(query) ?? [] })),
        first: vi.fn(() => Promise.resolve(handlers.first?.(query) ?? null)),
        run: vi.fn(() => Promise.resolve({ meta: { changes: handlers.run?.(query) ?? 0 } })),
      };
    }),
  } as unknown as D1Database;
}

describe("GET /api/users/:userId/regions", () => {
  it("ユーザーの登録済み地区一覧を返す", async () => {
    // Arrange
    const mockDB = createMockDB({
      all: () => [
        {
          id: "region-1",
          name: "豊川地区",
          calendar_url: "http://example.com/1",
          created_at: "2025-01-01",
        },
        {
          id: "region-2",
          name: "新玉地区",
          calendar_url: "http://example.com/2",
          created_at: "2025-01-02",
        },
      ],
    });

    // Act
    const res = await app.request("/api/users/user-1/regions", {}, { DB: mockDB } as any);
    const body = await res.json();

    // Assert
    expect(res.status).toBe(200);
    expect(body).toHaveLength(2);
    expect(body[0].name).toBe("豊川地区");
    expect(body[1].name).toBe("新玉地区");
  });

  it("登録地区がない場合は空配列を返す", async () => {
    // Arrange
    const mockDB = createMockDB({ all: () => [] });

    // Act
    const res = await app.request("/api/users/user-1/regions", {}, { DB: mockDB } as any);
    const body = await res.json();

    // Assert
    expect(res.status).toBe(200);
    expect(body).toEqual([]);
  });
});

describe("POST /api/users/:userId/regions", () => {
  it("地区を追加して 201 を返す", async () => {
    // Arrange
    const mockDB = createMockDB({
      first: (query) => {
        if (query.includes("COUNT")) return { count: 0 };
        if (query.includes("SELECT 1")) return null;
        return null;
      },
      run: () => 1,
    });

    // Act
    const res = await app.request(
      "/api/users/user-1/regions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regionId: "region-1" }),
      },
      { DB: mockDB } as any,
    );
    const body = await res.json();

    // Assert
    expect(res.status).toBe(201);
    expect(body.message).toBe("地区を追加しました");
  });

  it("2件超の登録で 400 エラーを返す", async () => {
    // Arrange
    const mockDB = createMockDB({
      first: (query) => {
        if (query.includes("COUNT")) return { count: 2 };
        return null;
      },
    });

    // Act
    const res = await app.request(
      "/api/users/user-1/regions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regionId: "region-3" }),
      },
      { DB: mockDB } as any,
    );
    const body = await res.json();

    // Assert
    expect(res.status).toBe(400);
    expect(body.error).toBe("登録できる地区は最大2件までです");
  });

  it("重複登録で 400 エラーを返す", async () => {
    // Arrange
    const mockDB = createMockDB({
      first: (query) => {
        if (query.includes("COUNT")) return { count: 1 };
        if (query.includes("SELECT 1")) return { 1: 1 };
        return null;
      },
    });

    // Act
    const res = await app.request(
      "/api/users/user-1/regions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regionId: "region-1" }),
      },
      { DB: mockDB } as any,
    );
    const body = await res.json();

    // Assert
    expect(res.status).toBe(400);
    expect(body.error).toBe("この地区は既に登録されています");
  });

  it("regionId が未指定の場合 400 エラーを返す", async () => {
    // Arrange
    const mockDB = createMockDB({});

    // Act
    const res = await app.request(
      "/api/users/user-1/regions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      },
      { DB: mockDB } as any,
    );
    const body = await res.json();

    // Assert
    expect(res.status).toBe(400);
    expect(body.error).toBe("regionId is required");
  });
});

describe("DELETE /api/users/:userId/regions/:regionId", () => {
  it("地区を解除して 200 を返す", async () => {
    // Arrange
    const mockDB = createMockDB({ run: () => 1 });

    // Act
    const res = await app.request("/api/users/user-1/regions/region-1", { method: "DELETE" }, {
      DB: mockDB,
    } as any);
    const body = await res.json();

    // Assert
    expect(res.status).toBe(200);
    expect(body.message).toBe("地区を解除しました");
  });

  it("存在しない地区の解除で 404 を返す", async () => {
    // Arrange
    const mockDB = createMockDB({ run: () => 0 });

    // Act
    const res = await app.request("/api/users/user-1/regions/nonexistent", { method: "DELETE" }, {
      DB: mockDB,
    } as any);
    const body = await res.json();

    // Assert
    expect(res.status).toBe(404);
    expect(body.error).toBe("指定された地区の登録が見つかりません");
  });
});
