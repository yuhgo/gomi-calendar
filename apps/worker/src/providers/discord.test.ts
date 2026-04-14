import { describe, it, expect, vi, beforeEach } from "vitest";
import { DiscordProvider } from "./discord";
import type { NotificationMessage } from "./types";

const MOCK_BOT_TOKEN = "test-bot-token";
const MOCK_USER_ID = "123456789";
const MOCK_CHANNEL_ID = "987654321";

const mockMessage: NotificationMessage = {
  title: "ごみ出し情報",
  body: "明日 4/15 (水): 燃えるごみ",
  calendarPdfUrl: "https://example.com/calendar.pdf",
};

describe("DiscordProvider", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("DMチャンネル作成→メッセージ送信が成功する", async () => {
    // Arrange
    const provider = new DiscordProvider(MOCK_BOT_TOKEN);
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url.includes("/users/@me/channels")) {
          return new Response(JSON.stringify({ id: MOCK_CHANNEL_ID }), {
            status: 200,
          });
        }
        if (url.includes(`/channels/${MOCK_CHANNEL_ID}/messages`)) {
          return new Response(JSON.stringify({ id: "msg-1" }), {
            status: 200,
          });
        }
        return new Response("Not Found", { status: 404 });
      });

    // Act
    const result = await provider.send(MOCK_USER_ID, mockMessage);

    // Assert
    expect(result.success).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // DMチャンネル作成リクエストの検証
    const dmCall = fetchSpy.mock.calls[0];
    expect(dmCall[0]).toContain("/users/@me/channels");
    const dmBody = JSON.parse((dmCall[1] as RequestInit).body as string);
    expect(dmBody.recipient_id).toBe(MOCK_USER_ID);

    // メッセージ送信リクエストの検証
    const msgCall = fetchSpy.mock.calls[1];
    expect(msgCall[0]).toContain(`/channels/${MOCK_CHANNEL_ID}/messages`);
    const msgBody = JSON.parse((msgCall[1] as RequestInit).body as string);
    expect(msgBody.content).toContain("**ごみ出し情報**");
    expect(msgBody.content).toContain("燃えるごみ");
    expect(msgBody.content).toContain("ごみカレンダー:");
  });

  it("DMチャンネル作成に失敗した場合、エラーを返す", async () => {
    // Arrange
    const provider = new DiscordProvider(MOCK_BOT_TOKEN);
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("Forbidden", { status: 403 }));

    // Act
    const result = await provider.send(MOCK_USER_ID, mockMessage);

    // Assert
    expect(result.success).toBe(false);
    expect(result.error).toContain("Discord DM channel creation failed: 403");
  });

  it("メッセージ送信に失敗した場合、エラーを返す", async () => {
    // Arrange
    const provider = new DiscordProvider(MOCK_BOT_TOKEN);
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: MOCK_CHANNEL_ID }), { status: 200 }))
      .mockResolvedValueOnce(new Response("Rate Limited", { status: 429 }));

    // Act
    const result = await provider.send(MOCK_USER_ID, mockMessage);

    // Assert
    expect(result.success).toBe(false);
    expect(result.error).toContain("Discord API error: 429");
  });

  it("calendarPdfUrl がない場合、カレンダーリンクを含まない", async () => {
    // Arrange
    const provider = new DiscordProvider(MOCK_BOT_TOKEN);
    const messageWithoutUrl: NotificationMessage = {
      title: "ごみ出し情報",
      body: "明日 4/15 (水): ごみ収集はありません",
    };
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input: string | URL | Request) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url.includes("/users/@me/channels")) {
          return new Response(JSON.stringify({ id: MOCK_CHANNEL_ID }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ id: "msg-1" }), { status: 200 });
      });

    // Act
    const result = await provider.send(MOCK_USER_ID, messageWithoutUrl);

    // Assert
    expect(result.success).toBe(true);
    const msgCall = fetchSpy.mock.calls[1];
    const msgBody = JSON.parse((msgCall[1] as RequestInit).body as string);
    expect(msgBody.content).not.toContain("ごみカレンダー:");
  });
});
