import type {
  NotificationProvider,
  NotificationMessage,
  NotificationResult,
} from "./types"

const LINE_API_URL = "https://api.line.me/v2/bot/message/push"

export class LineProvider implements NotificationProvider {
  constructor(private channelAccessToken: string) {}

  async send(
    userId: string,
    message: NotificationMessage,
  ): Promise<NotificationResult> {
    const text = this.formatMessage(message)

    const response = await fetch(LINE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.channelAccessToken}`,
      },
      body: JSON.stringify({
        to: userId,
        messages: [
          {
            type: "text",
            text,
          },
        ],
      }),
    })

    if (!response.ok) {
      const errorBody = await response.text()
      return {
        success: false,
        error: `LINE API error: ${response.status} ${errorBody}`,
      }
    }

    return { success: true }
  }

  private formatMessage(message: NotificationMessage): string {
    let text = `${message.title}\n\n${message.body}`
    if (message.calendarPdfUrl) {
      text += `\n\nごみカレンダー: ${message.calendarPdfUrl}`
    }
    return text
  }
}
