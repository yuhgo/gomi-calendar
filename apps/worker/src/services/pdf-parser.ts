import Anthropic from "@anthropic-ai/sdk"

export interface ParsedSchedule {
  date: string // YYYY-MM-DD
  garbageType: string // ごみ種類名
}

const PARSE_PROMPT = `このPDFは日本の自治体のごみ収集カレンダーです。
各日付に対して、どの種類のごみが収集されるかを抽出してください。

以下のJSON形式で出力してください。余計なテキストは不要です。JSONのみ返してください。

{
  "schedules": [
    { "date": "YYYY-MM-DD", "garbageType": "ごみ種類名" }
  ]
}

注意事項:
- 日付は必ず YYYY-MM-DD 形式にしてください
- ごみの種類名はPDFに記載されている通りの名前を使ってください
- 複数のごみ種類が同じ日に収集される場合は、それぞれ別のエントリとして出力してください
- 祝日等で収集がない日は含めないでください
- PDFに記載されている全ての月のデータを抽出してください`

/**
 * Claude APIを使ってPDFからごみ収集スケジュールを抽出する
 */
export async function parsePdfWithClaude(
  pdfBase64: string,
  apiKey: string,
): Promise<ParsedSchedule[]> {
  const client = new Anthropic({ apiKey })

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 16000,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "document",
            source: {
              type: "base64",
              media_type: "application/pdf",
              data: pdfBase64,
            },
          },
          {
            type: "text",
            text: PARSE_PROMPT,
          },
        ],
      },
    ],
  })

  const textContent = response.content.find((c) => c.type === "text")
  if (!textContent || textContent.type !== "text") {
    throw new Error("No text response from Claude API")
  }

  // JSONを抽出（コードブロックで囲まれている場合も対応）
  let jsonStr = textContent.text.trim()
  const codeBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim()
  }

  const parsed = JSON.parse(jsonStr) as { schedules: ParsedSchedule[] }
  return parsed.schedules
}

/**
 * R2からPDFを取得してbase64に変換する
 */
export async function getPdfAsBase64(
  bucket: R2Bucket,
  key: string,
): Promise<string> {
  const object = await bucket.get(key)
  if (!object) {
    throw new Error(`PDF not found in R2: ${key}`)
  }

  const arrayBuffer = await object.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)
  let binary = ""
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

/**
 * 解析結果をD1のgarbage_schedulesテーブルに保存する
 */
export async function saveSchedulesToDb(
  db: D1Database,
  regionId: string,
  garbageTypes: Array<{ id: string; name: string }>,
  schedules: ParsedSchedule[],
): Promise<{ inserted: number; skipped: number }> {
  // ごみ種類名 → IDのマップを作成
  const typeMap = new Map(garbageTypes.map((t) => [t.name, t.id]))

  let inserted = 0
  let skipped = 0
  const batchSize = 50
  const stmts: D1PreparedStatement[] = []

  for (const schedule of schedules) {
    const garbageTypeId = typeMap.get(schedule.garbageType)
    if (!garbageTypeId) {
      skipped++
      continue
    }

    const id = `${regionId}-${schedule.date}-${garbageTypeId}`
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO garbage_schedules (id, region_id, garbage_type_id, date)
           VALUES (?, ?, ?, ?)`,
        )
        .bind(id, regionId, garbageTypeId, schedule.date),
    )
    inserted++
  }

  // バッチで実行
  for (let i = 0; i < stmts.length; i += batchSize) {
    const batch = stmts.slice(i, i + batchSize)
    await db.batch(batch)
  }

  return { inserted, skipped }
}
