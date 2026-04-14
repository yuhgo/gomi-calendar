import { Hono } from "hono";
import { cors } from "hono/cors";
import { handleScheduledNotification } from "./services/scheduler";

type Bindings = {
  DB: D1Database;
  BUCKET: R2Bucket;
  LINE_CHANNEL_ACCESS_TOKEN: string;
  DISCORD_BOT_TOKEN: string;
};

export const app = new Hono<{ Bindings: Bindings }>();

app.use("/*", cors());

// グローバルエラーハンドラー
app.onError((err, c) => {
  console.error("Unhandled error:", err);
  return c.json({ error: err.message }, 500);
});

app.get("/", (c) => {
  return c.json({ message: "gomi-calendar API" });
});

// 地域一覧
app.get("/api/regions", async (c) => {
  const results = await c.env.DB.prepare("SELECT * FROM regions").all();
  return c.json(results.results);
});

// 指定地域のごみ種類一覧
app.get("/api/regions/:regionId/garbage-types", async (c) => {
  const regionId = c.req.param("regionId");
  const results = await c.env.DB.prepare("SELECT * FROM garbage_types WHERE region_id = ?")
    .bind(regionId)
    .all();
  return c.json(results.results);
});

// 指定地域・日付のスケジュール
app.get("/api/regions/:regionId/schedules", async (c) => {
  const regionId = c.req.param("regionId");
  const date = c.req.query("date");
  if (!date) {
    return c.json({ error: "date query parameter is required" }, 400);
  }
  const results = await c.env.DB.prepare(
    `SELECT gs.date, gt.name, gt.color
     FROM garbage_schedules gs
     JOIN garbage_types gt ON gs.garbage_type_id = gt.id
     WHERE gs.region_id = ? AND gs.date = ?
     ORDER BY gt.name`,
  )
    .bind(regionId, date)
    .all();
  return c.json(results.results);
});

// ユーザーの登録済み地区一覧
app.get("/api/users/:userId/regions", async (c) => {
  const userId = c.req.param("userId");
  const results = await c.env.DB.prepare(
    `SELECT r.id, r.name, r.calendar_url, ur.created_at
     FROM user_regions ur
     JOIN regions r ON ur.region_id = r.id
     WHERE ur.user_id = ?
     ORDER BY ur.created_at`,
  )
    .bind(userId)
    .all();
  return c.json(results.results);
});

// ユーザーに地区を追加（上限2件）
app.post("/api/users/:userId/regions", async (c) => {
  const userId = c.req.param("userId");
  const body = await c.req.json<{ regionId: string }>();
  const { regionId } = body;

  if (!regionId) {
    return c.json({ error: "regionId is required" }, 400);
  }

  // 現在の登録数を確認
  const countResult = await c.env.DB.prepare(
    "SELECT COUNT(*) as count FROM user_regions WHERE user_id = ?",
  )
    .bind(userId)
    .first<{ count: number }>();

  if (countResult && countResult.count >= 2) {
    return c.json({ error: "登録できる地区は最大2件までです" }, 400);
  }

  // 重複チェック
  const existing = await c.env.DB.prepare(
    "SELECT 1 FROM user_regions WHERE user_id = ? AND region_id = ?",
  )
    .bind(userId, regionId)
    .first();

  if (existing) {
    return c.json({ error: "この地区は既に登録されています" }, 400);
  }

  await c.env.DB.prepare("INSERT INTO user_regions (user_id, region_id) VALUES (?, ?)")
    .bind(userId, regionId)
    .run();

  return c.json({ message: "地区を追加しました" }, 201);
});

// ユーザーから地区を解除
app.delete("/api/users/:userId/regions/:regionId", async (c) => {
  const userId = c.req.param("userId");
  const regionId = c.req.param("regionId");

  const result = await c.env.DB.prepare(
    "DELETE FROM user_regions WHERE user_id = ? AND region_id = ?",
  )
    .bind(userId, regionId)
    .run();

  if (result.meta.changes === 0) {
    return c.json({ error: "指定された地区の登録が見つかりません" }, 404);
  }

  return c.json({ message: "地区を解除しました" });
});

// Cron Trigger ハンドラー
export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: Bindings, _ctx: ExecutionContext) {
    console.log("Cron triggered: sending garbage notifications");
    const result = await handleScheduledNotification(env.DB, {
      lineChannelAccessToken: env.LINE_CHANNEL_ACCESS_TOKEN,
      discordBotToken: env.DISCORD_BOT_TOKEN,
    });
    console.log(`Notification result: sent=${result.sent}, failed=${result.failed}`);
  },
};
