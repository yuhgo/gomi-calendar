import { Hono } from "hono"
import { cors } from "hono/cors"
import { handleScheduledNotification } from "./services/scheduler"

type Bindings = {
  DB: D1Database
  BUCKET: R2Bucket
  LINE_CHANNEL_ACCESS_TOKEN: string
}

const app = new Hono<{ Bindings: Bindings }>()

app.use("/*", cors())

// グローバルエラーハンドラー
app.onError((err, c) => {
  console.error("Unhandled error:", err)
  return c.json({ error: err.message }, 500)
})

app.get("/", (c) => {
  return c.json({ message: "gomi-calendar API" })
})

// 地域一覧
app.get("/api/regions", async (c) => {
  const results = await c.env.DB.prepare("SELECT * FROM regions").all()
  return c.json(results.results)
})

// 指定地域のごみ種類一覧
app.get("/api/regions/:regionId/garbage-types", async (c) => {
  const regionId = c.req.param("regionId")
  const results = await c.env.DB.prepare(
    "SELECT * FROM garbage_types WHERE region_id = ?",
  )
    .bind(regionId)
    .all()
  return c.json(results.results)
})

// 指定地域・日付のスケジュール
app.get("/api/regions/:regionId/schedules", async (c) => {
  const regionId = c.req.param("regionId")
  const date = c.req.query("date")
  if (!date) {
    return c.json({ error: "date query parameter is required" }, 400)
  }
  const results = await c.env.DB.prepare(
    `SELECT gs.date, gt.name, gt.color
     FROM garbage_schedules gs
     JOIN garbage_types gt ON gs.garbage_type_id = gt.id
     WHERE gs.region_id = ? AND gs.date = ?
     ORDER BY gt.name`,
  )
    .bind(regionId, date)
    .all()
  return c.json(results.results)
})

// Cron Trigger ハンドラー
export default {
  fetch: app.fetch,
  async scheduled(
    _event: ScheduledEvent,
    env: Bindings,
    _ctx: ExecutionContext,
  ) {
    console.log("Cron triggered: sending garbage notifications")
    const result = await handleScheduledNotification(
      env.DB,
      env.LINE_CHANNEL_ACCESS_TOKEN,
    )
    console.log(`Notification result: sent=${result.sent}, failed=${result.failed}`)
  },
}
