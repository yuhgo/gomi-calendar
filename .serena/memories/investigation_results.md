# Gomi Calendar - 徹底調査結果

## 1. トップページ・カレンダーページのルート定義とLoader

### トップページ（Index Route）
**ファイル**: `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/web/src/routes/index.tsx`

- **ルート定義**: Line 17 - `createFileRoute('/')` で定義
- **Loader**: Lines 18-31
  - 現在日付から3日間のスケジュール情報を取得
  - デフォルトリージョン: `'odawara-aratama'`（小田原市新玉地区）
  - `getMultiDaySchedules()` server functionを呼び出し
  - 取得データ: `{ results: { date, schedules }[] }`

### カレンダーページ
**ファイル**: `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/web/src/routes/calendar.tsx`

- **ルート定義**: Line 29 - `createFileRoute('/calendar')` で定義
- **Loader**: Lines 30-42
  - 今日の日付のスケジュール情報を初期ロード
  - デフォルトリージョン: `'odawara-aratama'`（小田原市新玉地区）
  - `getSchedules()` server functionを呼び出し
  - useEffect (Lines 58-81) で日付変更時に動的にスケジュール取得

---

## 2. 「ゴミ収集はありません」表示箇所

**ファイル**: `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/web/src/components/GarbageCard.tsx`

- **Line 55-57**: スケジュール配列が空の場合に表示
```typescript
: (
  <p className="m-0 text-sm text-foreground-400">
    ゴミ収集はありません
  </p>
)
```

- このメッセージは以下の条件で表示される:
  1. `loading` が false
  2. `schedules.length === 0`

---

## 3. Server Function と API 呼び出しの実装

### Server Function 層
**ファイル**: `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/web/src/lib/schedules.functions.ts`

- **`getSchedules()`** (Lines 11-21):
  - TanStack Start の `createServerFn()` で定義
  - API: `GET ${API_BASE}/api/regions/:regionId/schedules?date=:date`
  - 戻り値: `GarbageSchedule[]` (単日のスケジュール)

- **`getMultiDaySchedules()`** (Lines 23-39):
  - 複数日付のスケジュール一括取得
  - 内部で複数の `getSchedules()` 呼び出しを `Promise.all()` で並列実行
  - エラー時は空配列 `[]` を返す（Line 33）
  - API_BASE: `import.meta.env.VITE_API_URL || 'http://localhost:8788'`

### データソース
- **実装方式**: Backend の D1（CloudflareのSQLite）データベースから取得
- **ハードコードされた値**: なし（すべてDB参照）
- **モック**: なし（本番環境ではDB、開発環境はlocal Wrangler D1）

---

## 4. Backend API エンドポイント

### メインエンドポイント
**ファイル**: `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/worker/src/index.ts`

#### 1. リージョン一覧取得
- **エンドポイント**: `GET /api/regions` (Line 26-29)
- **処理**: `SELECT * FROM regions`
- **戻り値**: regions テーブルの全レコード

#### 2. ごみ種類一覧取得
- **エンドポイント**: `GET /api/regions/:regionId/garbage-types` (Line 32-40)
- **処理**: 指定regionIdのごみ種類をすべて取得
- **SQL**: 
```sql
SELECT * FROM garbage_types WHERE region_id = ?
```

#### 3. スケジュール取得（主要エンドポイント）
- **エンドポイント**: `GET /api/regions/:regionId/schedules?date=YYYY-MM-DD` (Line 43-59)
- **必須クエリパラメータ**: `date` (YYYY-MM-DD形式)
- **SQL処理** (Lines 49-55):
```sql
SELECT gs.date, gt.name, gt.color
FROM garbage_schedules gs
JOIN garbage_types gt ON gs.garbage_type_id = gt.id
WHERE gs.region_id = ? AND gs.date = ?
ORDER BY gt.name
```
- **戻り値**: `{ date, name, color }[]`
- このエンドポイントで「ゴミ収集がない日」= 結果が空配列となる

---

## 5. D1 データベーススキーマ

### テーブル構造

**regions テーブル** (地域マスタ)
- id: TEXT PRIMARY KEY
- name: TEXT
- calendar_url: TEXT
- created_at, updated_at: TEXT

**garbage_types テーブル** (ごみ種類マスタ)
- id: TEXT PRIMARY KEY
- region_id: TEXT (FK→regions.id)
- name: TEXT
- color: TEXT (例: '#FF6B35')

**garbage_schedules テーブル** (スケジュール)
- id: TEXT PRIMARY KEY
- region_id: TEXT (FK→regions.id)
- garbage_type_id: TEXT (FK→garbage_types.id)
- date: TEXT (YYYY-MM-DD形式)
- インデックス: `(region_id, date)` で高速クエリ

**その他**: users, notification_logs テーブル（LINE通知機能用）

---

## 6. マイグレーション・シードデータ

**ファイル**:
- `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/worker/migrations/0001_init.sql` - スキーマ定義
- `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/worker/migrations/0002_seed-odawara.sql` - 小田原豊川地区のマスタデータ
- `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/worker/migrations/0003_seed-aratama-mannen.sql` - 新玉・万年地区のマスタデータ

**重要**: garbage_schedules テーブルのシードデータは **存在しない**
→ スケジュール情報は外部ソース（ウェブスクレイピング等）で別途ロードされると推測

---

## 7. 通知機能での「ゴミ収集はありません」表示

**ファイル**: `/Users/yamamotoyugo/ghq/github.com/yuhgo/gomi-calendar/apps/worker/src/services/scheduler.ts`

- **Line 57**: 明日のスケジュールが空の場合
```typescript
body += `明日 ${tomorrowFormatted}: ごみ収集はありません`
```

- **Line 66**: 明後日のスケジュールが空の場合
```typescript
body += `明後日 ${dayAfterFormatted}: ごみ収集はありません`
```

- Cron トリガーで毎日実行（Hono scheduled handler）

---

## データフロー図

```
ユーザー
    ↓
[TanStack Start] Router
    ↓
loader: getMultiDaySchedules() / getSchedules() [Server Function]
    ↓
fetch(`/api/regions/:regionId/schedules?date=:date`)
    ↓
[Hono API @ Cloudflare Workers]
    ↓
D1 Database (garbage_schedules JOIN garbage_types)
    ↓
結果: GarbageSchedule[] または []
    ↓
[GarbageCard Component]
    ↓
if (schedules.length > 0) → チップ表示
else → 「ゴミ収集はありません」表示
```

---

## まとめ

- **フロントエンド**: TanStack Start + React Router
- **バックエンド**: Hono + Cloudflare Workers
- **DB**: D1（SQLite）
- **データ取得**: 完全にDB駆動（ハードコード・モックなし）
- **「ゴミ収集なし」**: DBクエリが空結果を返した場合
- **Schedule データの初期化**: マイグレーションでは定義されていない（別途の仕組みで投入）
