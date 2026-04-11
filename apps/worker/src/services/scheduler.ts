import { LineProvider } from "../providers/line"
import type { NotificationMessage } from "../providers/types"

interface ScheduleRow {
  date: string
  name: string
  color: string
}

interface UserRow {
  id: string
  line_user_id: string
  region_id: string
  region_name: string
  calendar_url: string
}

/**
 * 日付をJSTで YYYY-MM-DD 形式にフォーマット
 */
export function toJstDateString(date: Date): string {
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000)
  return jst.toISOString().split("T")[0]
}

/**
 * 日付を「M/D (曜日)」形式にフォーマット
 */
export function formatDateJp(dateStr: string): string {
  const days = ["日", "月", "火", "水", "木", "金", "土"]
  const date = new Date(dateStr + "T00:00:00+09:00")
  const month = date.getMonth() + 1
  const day = date.getDate()
  const dayOfWeek = days[date.getDay()]
  return `${month}/${day} (${dayOfWeek})`
}

/**
 * 通知メッセージを組み立てる
 */
export function buildNotificationMessage(
  tomorrowDate: string,
  dayAfterDate: string,
  tomorrowSchedules: ScheduleRow[],
  dayAfterSchedules: ScheduleRow[],
  calendarUrl: string,
): NotificationMessage {
  const tomorrowFormatted = formatDateJp(tomorrowDate)
  const dayAfterFormatted = formatDateJp(dayAfterDate)

  let body = ""

  if (tomorrowSchedules.length > 0) {
    const types = tomorrowSchedules.map((s) => s.name).join("、")
    body += `明日 ${tomorrowFormatted}: ${types}`
  } else {
    body += `明日 ${tomorrowFormatted}: ごみ収集はありません`
  }

  body += "\n"

  if (dayAfterSchedules.length > 0) {
    const types = dayAfterSchedules.map((s) => s.name).join("、")
    body += `明後日 ${dayAfterFormatted}: ${types}`
  } else {
    body += `明後日 ${dayAfterFormatted}: ごみ収集はありません`
  }

  return {
    title: "ごみ出し情報",
    body,
    calendarPdfUrl: calendarUrl,
  }
}

/**
 * Cronトリガーのメイン処理
 * 全ユーザーに明日・明後日のごみ出し情報を通知する
 */
export async function handleScheduledNotification(
  db: D1Database,
  lineChannelAccessToken: string,
): Promise<{ sent: number; failed: number }> {
  const now = new Date()
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  const dayAfter = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)

  const tomorrowDate = toJstDateString(tomorrow)
  const dayAfterDate = toJstDateString(dayAfter)

  // 通知対象ユーザーを取得
  const users = await db
    .prepare(
      `SELECT u.id, u.line_user_id, u.region_id, r.name as region_name, r.calendar_url
       FROM users u
       JOIN regions r ON u.region_id = r.id
       WHERE u.notify_enabled = 1`,
    )
    .all<UserRow>()

  if (users.results.length === 0) {
    return { sent: 0, failed: 0 }
  }

  const lineProvider = new LineProvider(lineChannelAccessToken)
  let sent = 0
  let failed = 0

  for (const user of users.results) {
    // 明日・明後日のスケジュールを取得
    const [tomorrowResult, dayAfterResult] = await Promise.all([
      db
        .prepare(
          `SELECT gs.date, gt.name, gt.color
           FROM garbage_schedules gs
           JOIN garbage_types gt ON gs.garbage_type_id = gt.id
           WHERE gs.region_id = ? AND gs.date = ?`,
        )
        .bind(user.region_id, tomorrowDate)
        .all<ScheduleRow>(),
      db
        .prepare(
          `SELECT gs.date, gt.name, gt.color
           FROM garbage_schedules gs
           JOIN garbage_types gt ON gs.garbage_type_id = gt.id
           WHERE gs.region_id = ? AND gs.date = ?`,
        )
        .bind(user.region_id, dayAfterDate)
        .all<ScheduleRow>(),
    ])

    const message = buildNotificationMessage(
      tomorrowDate,
      dayAfterDate,
      tomorrowResult.results,
      dayAfterResult.results,
      user.calendar_url,
    )

    const result = await lineProvider.send(user.line_user_id, message)

    // ログを記録
    const logId = `${user.id}-${tomorrowDate}-${Date.now()}`
    await db
      .prepare(
        `INSERT INTO notification_logs (id, user_id, status, message)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(
        logId,
        user.id,
        result.success ? "success" : "failure",
        `${message.title}\n${message.body}`,
      )
      .run()

    if (result.success) {
      sent++
    } else {
      failed++
      console.error(
        `Failed to send notification to user ${user.id}: ${result.error}`,
      )
    }
  }

  return { sent, failed }
}
