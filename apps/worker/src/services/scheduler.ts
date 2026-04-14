import { LineProvider } from "../providers/line";
import { DiscordProvider } from "../providers/discord";
import type { NotificationMessage, NotificationProvider } from "../providers/types";

interface ScheduleRow {
  date: string;
  name: string;
  color: string;
}

interface UserRow {
  id: string;
  provider: string;
  provider_user_id: string;
}

interface UserRegionRow {
  region_id: string;
  region_name: string;
  calendar_url: string;
}

export interface RegionSchedule {
  regionName: string;
  calendarUrl: string;
  tomorrowSchedules: ScheduleRow[];
  dayAfterSchedules: ScheduleRow[];
}

/**
 * 日付をJSTで YYYY-MM-DD 形式にフォーマット
 */
export function toJstDateString(date: Date): string {
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().split("T")[0];
}

/**
 * 日付を「M/D (曜日)」形式にフォーマット
 */
export function formatDateJp(dateStr: string): string {
  const days = ["日", "月", "火", "水", "木", "金", "土"];
  const date = new Date(dateStr + "T00:00:00+09:00");
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dayOfWeek = days[date.getDay()];
  return `${month}/${day} (${dayOfWeek})`;
}

/**
 * 1地区分の通知メッセージボディを組み立てる
 */
function buildRegionBody(
  tomorrowDate: string,
  dayAfterDate: string,
  tomorrowSchedules: ScheduleRow[],
  dayAfterSchedules: ScheduleRow[],
): string {
  const tomorrowFormatted = formatDateJp(tomorrowDate);
  const dayAfterFormatted = formatDateJp(dayAfterDate);

  let body = "";

  if (tomorrowSchedules.length > 0) {
    const types = tomorrowSchedules.map((s) => s.name).join("、");
    body += `明日 ${tomorrowFormatted}: ${types}`;
  } else {
    body += `明日 ${tomorrowFormatted}: ごみ収集はありません`;
  }

  body += "\n";

  if (dayAfterSchedules.length > 0) {
    const types = dayAfterSchedules.map((s) => s.name).join("、");
    body += `明後日 ${dayAfterFormatted}: ${types}`;
  } else {
    body += `明後日 ${dayAfterFormatted}: ごみ収集はありません`;
  }

  return body;
}

/**
 * 通知メッセージを組み立てる（複数地区対応）
 */
export function buildNotificationMessage(
  tomorrowDate: string,
  dayAfterDate: string,
  regionSchedules: RegionSchedule[],
): NotificationMessage {
  let body: string;

  if (regionSchedules.length === 1) {
    // 1地区の場合は従来通りのシンプルなフォーマット
    const region = regionSchedules[0];
    body = buildRegionBody(
      tomorrowDate,
      dayAfterDate,
      region.tomorrowSchedules,
      region.dayAfterSchedules,
    );
  } else {
    // 複数地区の場合は【地区名】セクション形式
    const sections = regionSchedules.map((region) => {
      const regionBody = buildRegionBody(
        tomorrowDate,
        dayAfterDate,
        region.tomorrowSchedules,
        region.dayAfterSchedules,
      );
      return `【${region.regionName}】\n${regionBody}`;
    });
    body = sections.join("\n\n");
  }

  return {
    title: "ごみ出し情報",
    body,
    calendarPdfUrl: regionSchedules[0]?.calendarUrl,
  };
}

/**
 * Cronトリガーのメイン処理
 * 全ユーザーに明日・明後日のごみ出し情報を通知する
 */
export interface ProviderTokens {
  lineChannelAccessToken: string;
  discordBotToken: string;
}

function getProvider(providerType: string, tokens: ProviderTokens): NotificationProvider | null {
  switch (providerType) {
    case "line":
      return new LineProvider(tokens.lineChannelAccessToken);
    case "discord":
      return new DiscordProvider(tokens.discordBotToken);
    default:
      return null;
  }
}

export async function handleScheduledNotification(
  db: D1Database,
  tokens: ProviderTokens,
): Promise<{ sent: number; failed: number }> {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const dayAfter = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

  const tomorrowDate = toJstDateString(tomorrow);
  const dayAfterDate = toJstDateString(dayAfter);

  // 通知対象ユーザーを取得
  const users = await db
    .prepare(`SELECT id, provider, provider_user_id FROM users WHERE notify_enabled = 1`)
    .all<UserRow>();

  if (users.results.length === 0) {
    return { sent: 0, failed: 0 };
  }

  let sent = 0;
  let failed = 0;

  for (const user of users.results) {
    // ユーザーの登録地区一覧を取得
    const regions = await db
      .prepare(
        `SELECT ur.region_id, r.name as region_name, r.calendar_url
         FROM user_regions ur
         JOIN regions r ON ur.region_id = r.id
         WHERE ur.user_id = ?
         ORDER BY ur.created_at`,
      )
      .bind(user.id)
      .all<UserRegionRow>();

    if (regions.results.length === 0) {
      continue;
    }

    // 各地区の明日・明後日のスケジュールを取得
    const regionSchedules: RegionSchedule[] = await Promise.all(
      regions.results.map(async (region) => {
        const [tomorrowResult, dayAfterResult] = await Promise.all([
          db
            .prepare(
              `SELECT gs.date, gt.name, gt.color
               FROM garbage_schedules gs
               JOIN garbage_types gt ON gs.garbage_type_id = gt.id
               WHERE gs.region_id = ? AND gs.date = ?`,
            )
            .bind(region.region_id, tomorrowDate)
            .all<ScheduleRow>(),
          db
            .prepare(
              `SELECT gs.date, gt.name, gt.color
               FROM garbage_schedules gs
               JOIN garbage_types gt ON gs.garbage_type_id = gt.id
               WHERE gs.region_id = ? AND gs.date = ?`,
            )
            .bind(region.region_id, dayAfterDate)
            .all<ScheduleRow>(),
        ]);

        return {
          regionName: region.region_name,
          calendarUrl: region.calendar_url,
          tomorrowSchedules: tomorrowResult.results,
          dayAfterSchedules: dayAfterResult.results,
        };
      }),
    );

    const message = buildNotificationMessage(tomorrowDate, dayAfterDate, regionSchedules);

    const provider = getProvider(user.provider, tokens);
    if (!provider) {
      console.error(`Unknown provider "${user.provider}" for user ${user.id}`);
      failed++;
      continue;
    }

    const result = await provider.send(user.provider_user_id, message);

    // ログを記録
    const logId = `${user.id}-${tomorrowDate}-${Date.now()}`;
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
      .run();

    if (result.success) {
      sent++;
    } else {
      failed++;
      console.error(`Failed to send notification to user ${user.id}: ${result.error}`);
    }
  }

  return { sent, failed };
}
