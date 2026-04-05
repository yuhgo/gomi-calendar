# gomi-calendar Plans

## 概要

市区町村のごみカレンダーPDFを自動取得・解析し、毎日21時にLINEで明日のごみ出し情報を通知するアプリ。
引っ越しても地域設定を変更するだけで対応できる。

## 技術スタック

| レイヤー | 技術 |
|---------|------|
| フロントエンド | TanStack Start (React) |
| バックエンドAPI | Hono |
| DB | Cloudflare D1 (SQLite) |
| ストレージ | Cloudflare R2 (PDF保存) |
| スケジュール | Cloudflare Cron Triggers (毎日21時JST) |
| 通知 | LINE Messaging API (プロバイダー非依存設計) |
| PDF解析 | Claude API |
| ツールチェーン | Vite+ (lint/format/test/build/monorepo) |
| デプロイ | Cloudflare Workers/Pages |

## モノレポ構成

```
gomi-calendar/
├── apps/
│   ├── web/                # TanStack Start → Cloudflare Pages
│   │   ├── src/
│   │   │   ├── routes/     # ページルーティング
│   │   │   ├── components/ # UIコンポーネント
│   │   │   └── lib/        # フロント用ユーティリティ
│   │   ├── vite.config.ts
│   │   └── wrangler.jsonc
│   └── worker/             # Hono → Cloudflare Workers
│       ├── src/
│       │   ├── routes/     # APIエンドポイント
│       │   ├── services/   # ビジネスロジック
│       │   │   ├── pdf-fetcher.ts      # PDF自動取得
│       │   │   ├── pdf-parser.ts       # Claude APIでPDF解析
│       │   │   ├── notification.ts     # 通知サービス (プロバイダー非依存)
│       │   │   └── scheduler.ts        # Cron処理
│       │   ├── providers/  # 通知プロバイダー
│       │   │   ├── line.ts             # LINE Messaging API
│       │   │   └── types.ts            # プロバイダーインターフェース
│       │   └── db/
│       │       ├── schema.ts           # D1スキーマ
│       │       └── migrations/         # マイグレーション
│       ├── wrangler.jsonc
│       └── vite.config.ts
├── packages/
│   └── shared/             # 共通型定義・ユーティリティ
│       ├── src/
│       │   └── types/
│       │       ├── garbage.ts          # ごみ種類の型定義
│       │       ├── region.ts           # 地域設定の型定義
│       │       └── notification.ts     # 通知関連の型定義
│       └── package.json
├── Plans.md
├── CLAUDE.md
└── vite.config.ts          # ルート設定
```

## DBスキーマ (D1)

### regions (地域)
| カラム | 型 | 説明 |
|--------|------|------|
| id | TEXT PK | UUID |
| name | TEXT | 地域名 (例: 神奈川県小田原市) |
| calendar_url | TEXT | ごみカレンダーPDFのURL |
| created_at | TEXT | 作成日時 |
| updated_at | TEXT | 更新日時 |

### garbage_types (ごみ種類)
| カラム | 型 | 説明 |
|--------|------|------|
| id | TEXT PK | UUID |
| region_id | TEXT FK | 地域ID |
| name | TEXT | ごみ種類名 (例: 燃えるごみ, 資源ごみ) |
| color | TEXT | 表示色 (カレンダーUI用) |

### garbage_schedules (ごみスケジュール)
| カラム | 型 | 説明 |
|--------|------|------|
| id | TEXT PK | UUID |
| region_id | TEXT FK | 地域ID |
| garbage_type_id | TEXT FK | ごみ種類ID |
| date | TEXT | 収集日 (YYYY-MM-DD) |

### users (ユーザー)
| カラム | 型 | 説明 |
|--------|------|------|
| id | TEXT PK | UUID |
| region_id | TEXT FK | 地域ID |
| line_user_id | TEXT | LINE ユーザーID |
| notify_enabled | INTEGER | 通知ON/OFF |
| created_at | TEXT | 作成日時 |

### notification_logs (通知ログ)
| カラム | 型 | 説明 |
|--------|------|------|
| id | TEXT PK | UUID |
| user_id | TEXT FK | ユーザーID |
| sent_at | TEXT | 送信日時 |
| status | TEXT | 成功/失敗 |
| message | TEXT | 送信内容 |

## 通知メッセージ例

```
🗑 明日のごみ出し情報

📅 明日 (4/1 火): 燃えるごみ
📅 明後日 (4/2 水): 資源ごみ

📄 ごみカレンダー: https://example.com/calendar.pdf
```

## 通知プロバイダー設計

```typescript
// プロバイダーインターフェース
interface NotificationProvider {
  send(userId: string, message: NotificationMessage): Promise<Result>
}

// LINE実装
class LineProvider implements NotificationProvider { ... }

// 将来の拡張例
class DiscordProvider implements NotificationProvider { ... }
class SlackProvider implements NotificationProvider { ... }
```

## タスク一覧

### Phase 1: プロジェクト基盤 `cc:DONE`
- [x] Vite+ でモノレポ初期化
- [x] apps/web (TanStack Start) セットアップ
- [x] apps/worker (Hono + Cloudflare Workers) セットアップ
- [x] packages/shared セットアップ
- [x] Cloudflare D1 / R2 バインディング設定

### Phase 2: DB・データモデル `cc:DONE`
- [x] D1スキーマ定義・マイグレーション作成
- [x] 地域マスタデータ投入 (小田原市: 豊川・新玉・万年地区)

### Phase 3: PDF取得・解析（GitHub Actions + Claude Code） `cc:WIP`
- [x] 小田原市ごみカレンダーPDF URLの調査
- [x] GitHub Actions + Claude Code でPDF解析 → D1投入の方針決定
- [ ] GitHub Actions ワークフロー作成（Claude Code でPDF解析 → wrangler d1 execute でD1投入）

### Phase 4: 通知機能 `cc:DONE`
- [x] 通知プロバイダーインターフェース設計
- [x] LINE Messaging API プロバイダー実装
- [x] 通知メッセージ組み立てロジック
- [x] Cloudflare Cron Triggers 設定 (毎日21時JST)

### Phase 5: フロントエンド `cc:DONE`
- [x] ホームページ (今日・明日・明後日のごみ出し情報)
- [x] ごみカレンダー表示ページ (月間カレンダー)
- [ ] 地域設定ページ (地域選択)
- [ ] ユーザー設定ページ (通知ON/OFF)
- [ ] Cloudflare Pagesへのデプロイ設定

### Phase 6: 運用・改善 `cc:TODO`
- [ ] GitHub Actions ワークフロー（PDF解析 → D1投入）
- [ ] エラーハンドリング・リトライ
- [ ] 通知ログ・モニタリング
