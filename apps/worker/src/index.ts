import { Hono } from "hono"
import { cors } from "hono/cors"
import {
  fetchCalendarPagePdfUrls,
  downloadAndStorePdf,
  generateR2Key,
} from "./services/pdf-fetcher"
import {
  parsePdfWithClaude,
  getPdfAsBase64,
  saveSchedulesToDb,
} from "./services/pdf-parser"
import { handleScheduledNotification } from "./services/scheduler"

type Bindings = {
  DB: D1Database
  BUCKET: R2Bucket
  LINE_CHANNEL_ACCESS_TOKEN: string
  ANTHROPIC_API_KEY: string
}

const app = new Hono<{ Bindings: Bindings }>()

app.use("/*", cors())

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

// PDF取得: カレンダーページからPDF URLを一覧取得
app.get("/api/regions/:regionId/pdf-urls", async (c) => {
  const regionId = c.req.param("regionId")
  const region = await c.env.DB.prepare("SELECT * FROM regions WHERE id = ?")
    .bind(regionId)
    .first()
  if (!region) {
    return c.json({ error: "Region not found" }, 404)
  }
  const urls = await fetchCalendarPagePdfUrls(region.calendar_url as string)
  return c.json(urls)
})

// PDF取得・保存: 指定URLのPDFをダウンロードしてR2に保存
app.post("/api/regions/:regionId/download-pdf", async (c) => {
  const regionId = c.req.param("regionId")
  const body = await c.req.json<{ pdfUrl: string }>()
  if (!body.pdfUrl) {
    return c.json({ error: "pdfUrl is required" }, 400)
  }

  const now = new Date()
  const key = generateR2Key(regionId, now.getFullYear())
  const result = await downloadAndStorePdf(body.pdfUrl, c.env.BUCKET, key)

  return c.json({ key, size: result.size })
})

// PDF解析: R2に保存されたPDFをClaude APIで解析してD1に保存
app.post("/api/regions/:regionId/parse-pdf", async (c) => {
  const regionId = c.req.param("regionId")
  const body = await c.req.json<{ r2Key: string }>()
  if (!body.r2Key) {
    return c.json({ error: "r2Key is required" }, 400)
  }

  // PDFをbase64で取得
  const pdfBase64 = await getPdfAsBase64(c.env.BUCKET, body.r2Key)

  // Claude APIで解析
  const schedules = await parsePdfWithClaude(
    pdfBase64,
    c.env.ANTHROPIC_API_KEY,
  )

  // ごみ種類マスタを取得
  const garbageTypes = await c.env.DB.prepare(
    "SELECT id, name FROM garbage_types WHERE region_id = ?",
  )
    .bind(regionId)
    .all<{ id: string; name: string }>()

  // D1に保存
  const result = await saveSchedulesToDb(
    c.env.DB,
    regionId,
    garbageTypes.results,
    schedules,
  )

  return c.json({
    parsed: schedules.length,
    inserted: result.inserted,
    skipped: result.skipped,
  })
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
