import type { NotificationProvider, NotificationMessage, NotificationResult } from "./types";

const DISCORD_API_URL = "https://discord.com/api/v10";

export class DiscordProvider implements NotificationProvider {
  constructor(private botToken: string) {}

  async send(userId: string, message: NotificationMessage): Promise<NotificationResult> {
    // ユーザーとのDMチャンネルを作成（既存なら既存を返す）
    const channel = await this.createDmChannel(userId);
    if (!channel.success) {
      return { success: false, error: channel.error };
    }

    const text = this.formatMessage(message);

    const response = await fetch(`${DISCORD_API_URL}/channels/${channel.channelId}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bot ${this.botToken}`,
      },
      body: JSON.stringify({ content: text }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return {
        success: false,
        error: `Discord API error: ${response.status} ${errorBody}`,
      };
    }

    return { success: true };
  }

  private async createDmChannel(
    userId: string,
  ): Promise<{ success: true; channelId: string } | { success: false; error: string }> {
    const response = await fetch(`${DISCORD_API_URL}/users/@me/channels`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bot ${this.botToken}`,
      },
      body: JSON.stringify({ recipient_id: userId }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return {
        success: false,
        error: `Discord DM channel creation failed: ${response.status} ${errorBody}`,
      };
    }

    const data = (await response.json()) as { id: string };
    return { success: true, channelId: data.id };
  }

  private formatMessage(message: NotificationMessage): string {
    let text = `**${message.title}**\n\n${message.body}`;
    if (message.calendarPdfUrl) {
      text += `\n\nごみカレンダー: ${message.calendarPdfUrl}`;
    }
    return text;
  }
}
