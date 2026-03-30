const BASE_URL = "https://www.city.odawara.kanagawa.jp"

/**
 * カレンダーページHTMLからPDF URLを抽出する
 */
export function extractPdfUrls(
  html: string,
): Array<{ name: string; url: string }> {
  const results: Array<{ name: string; url: string }> = []
  // PDFリンクを正規表現で抽出
  // パターン: <a href="/global-image/...pdf">地区名</a>
  const regex =
    /<a[^>]+href="([^"]+\.pdf)"[^>]*>([^<]*(?:地区|カレンダー)[^<]*)<\/a>/gi
  let match: RegExpExecArray | null
  while ((match = regex.exec(html)) !== null) {
    const path = match[1]
    const name = match[2].trim()
    const url = path.startsWith("http") ? path : `${BASE_URL}${path}`
    results.push({ name, url })
  }

  // 上記で取れない場合、全PDFリンクを取得
  if (results.length === 0) {
    const pdfRegex = /<a[^>]+href="([^"]+\.pdf)"[^>]*>([^<]+)<\/a>/gi
    while ((match = pdfRegex.exec(html)) !== null) {
      const path = match[1]
      const name = match[2].trim()
      const url = path.startsWith("http") ? path : `${BASE_URL}${path}`
      results.push({ name, url })
    }
  }

  return results
}

/**
 * カレンダーページから地区別PDFのURLを取得する
 */
export async function fetchCalendarPagePdfUrls(
  calendarPageUrl: string,
): Promise<Array<{ name: string; url: string }>> {
  const response = await fetch(calendarPageUrl)
  if (!response.ok) {
    throw new Error(
      `Failed to fetch calendar page: ${response.status} ${response.statusText}`,
    )
  }
  const html = await response.text()
  return extractPdfUrls(html)
}

/**
 * PDFをダウンロードしてR2に保存する
 */
export async function downloadAndStorePdf(
  pdfUrl: string,
  bucket: R2Bucket,
  key: string,
): Promise<{ size: number }> {
  const response = await fetch(pdfUrl)
  if (!response.ok) {
    throw new Error(
      `Failed to download PDF: ${response.status} ${response.statusText}`,
    )
  }

  const pdfBuffer = await response.arrayBuffer()

  await bucket.put(key, pdfBuffer, {
    httpMetadata: {
      contentType: "application/pdf",
    },
    customMetadata: {
      sourceUrl: pdfUrl,
      downloadedAt: new Date().toISOString(),
    },
  })

  return { size: pdfBuffer.byteLength }
}

/**
 * R2のキーを生成する
 * 例: odawara/toyokawa/2026-04.pdf
 */
export function generateR2Key(
  regionId: string,
  year: number,
  month?: number,
): string {
  if (month) {
    return `calendars/${regionId}/${year}-${String(month).padStart(2, "0")}.pdf`
  }
  return `calendars/${regionId}/${year}.pdf`
}
