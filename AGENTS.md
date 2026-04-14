# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

小田原市のごみ収集カレンダーPDFを自動取得・解析し、LINE通知で翌日・翌々日のごみ出し情報を届けるシステム。Cloudflare（Workers / Pages / D1 / R2）上で動作する。

## ディレクトリ構成

```
gomi-calendar/
├── apps/
│   ├── web/                    # TanStack Start + React 19 + Tailwind CSS（Cloudflare Pages）
│   │   ├── src/
│   │   │   ├── components/     # UIコンポーネント（Header, Footer, GarbageCard）
│   │   │   ├── lib/            # ユーティリティ・server functions（*.functions.ts）
│   │   │   ├── routes/         # TanStack Router ページ（index, calendar）
│   │   │   ├── router.tsx      # ルーター設定
│   │   │   ├── routeTree.gen.ts # 自動生成ルートツリー（編集禁止）
│   │   │   └── styles.css      # グローバルスタイル
│   │   ├── e2e/                # Playwright E2Eテスト
│   │   ├── public/             # 静的ファイル
│   │   ├── wrangler.jsonc      # Cloudflare Pages 設定
│   │   └── vite.config.ts
│   │
│   └── worker/                 # Hono API + Cloudflare Workers
│       ├── src/
│       │   ├── routes/         # APIルートハンドラ（※今は index.ts に直書き）
│       │   ├── services/       # ビジネスロジック
│       │   │   └── scheduler.ts  # Cron通知のメイン処理
│       │   ├── providers/      # 外部サービス連携
│       │   │   ├── types.ts    # NotificationProvider インターフェース
│       │   │   └── line.ts     # LINE Messaging API 実装
│       │   ├── db/             # DB関連（マイグレーションヘルパー等）
│       │   └── index.ts        # Honoアプリ エントリポイント + Cron Trigger
│       ├── migrations/         # D1 マイグレーションSQL
│       │   ├── 0001_init.sql           # テーブル定義
│       │   ├── 0002_seed-odawara.sql   # 小田原地区シード
│       │   ├── 0003_seed-aratama-mannen.sql  # 新玉・万年地区シード
│       │   └── 0004_seed-schedules.sql       # スケジュールデータ
│       └── wrangler.jsonc      # Cloudflare Workers 設定
│
├── packages/
│   └── shared/                 # 共有型定義パッケージ
│       └── src/types/
│           ├── garbage.ts      # GarbageType, GarbageSchedule
│           ├── region.ts       # Region
│           ├── user.ts         # User
│           └── notification.ts # NotificationMessage, NotificationProvider
│
├── FeaturePlan.md              # 機能計画書（マルチユーザー対応）
├── Plans.md                    # 実装タスク管理
├── AGENTS.md                   # ← このファイル（CLAUDE.mdの実体）
└── CLAUDE.md                   # @AGENTS.md を参照
```

## 開発コマンド

```bash
# 依存関係インストール
pnpm install

# Web（TanStack Start フロントエンド）
cd apps/web && pnpm dev      # Vite dev server (port 3000)
cd apps/web && pnpm test     # Vitest
cd apps/web && pnpm deploy   # Cloudflare Pages デプロイ

# Worker（Hono API）
cd apps/worker && pnpm dev           # Wrangler ローカル起動
cd apps/worker && pnpm deploy        # Cloudflare Workers デプロイ

# 型チェック
cd apps/worker && pnpm check
cd packages/shared && pnpm check
```

## アーキテクチャ

pnpm workspace モノレポ（ビルドツール: vite-plus）。

### データフロー

1. **PDF取得・解析**: Claude Codeの専用スキルでPDFを解析し、D1にスケジュールデータを投入
2. **Web表示**: TanStack Start の server function → Worker API → D1 からスケジュール取得
3. **通知**: Cron Trigger（毎日21:00 JST = 12:00 UTC）→ D1から翌日のスケジュール取得 → ユーザーの登録プロバイダー（LINE / Discord）でプッシュ通知

### DB（Cloudflare D1 / SQLite）

マイグレーション: `apps/worker/migrations/`

**テーブル構成**:

| テーブル | 説明 |
|---------|------|
| `regions` | 地区マスタ（id, name, calendar_url） |
| `garbage_types` | ごみ種類マスタ（id, region_id, name, color） |
| `garbage_schedules` | 収集スケジュール（id, region_id, garbage_type_id, date） |
| `users` | ユーザー（id, provider, provider_user_id, notify_enabled） |
| `user_regions` | ユーザー×地区の中間テーブル（user_id, region_id, created_at）※1ユーザー最大2地区 |
| `notification_logs` | 通知ログ（id, user_id, sent_at, status, message） |

**主要リレーション**: `user_regions.user_id → users.id`、`user_regions.region_id → regions.id`、`garbage_types.region_id → regions.id`、`garbage_schedules.region_id → regions.id`

### 通知プロバイダーパターン

`apps/worker/src/providers/types.ts` の `NotificationProvider` インターフェースを実装する形で拡張可能（LINE・Discord対応済み）。

### API エンドポイント（Worker）

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/` | ヘルスチェック |
| GET | `/api/regions` | 地域一覧 |
| GET | `/api/regions/:regionId/garbage-types` | 指定地域のごみ種類一覧 |
| GET | `/api/regions/:regionId/schedules?date=YYYY-MM-DD` | 指定地域・日付のスケジュール |
| GET | `/api/users/:userId/regions` | ユーザーの登録地区一覧 |
| POST | `/api/users/:userId/regions` | ユーザーに地区を追加（上限2件） |
| DELETE | `/api/users/:userId/regions/:regionId` | ユーザーから地区を削除 |

### PDF解析（Claude Code スキル）

ごみカレンダーPDFの解析は、`skill-creator` で作成した専用スキルが担当する。

- **実行方法**: 管理者がClaude Code上で手動実行（年1〜2回）
- **処理**: PDFを読み取り・構造化 → Wrangler CLI経由でD1に投入
- **頻度**: ごみカレンダーは年度単位（4月〜翌3月）なので年1〜2回程度
- **詳細**: `FeaturePlan.md` の Feature 3 を参照

## 環境変数・シークレット

### Worker バインディング

- `DB` — D1 データベース
- `BUCKET` — R2 バケット
- `LINE_CHANNEL_ACCESS_TOKEN` — LINE通知用
- `DISCORD_BOT_TOKEN` — Discord Bot通知用

### シークレット管理

シークレットは Bitwarden Secrets Manager（`bws`）で管理。bwsプロジェクトID: `e73d9e5d-d279-49b6-b8d3-b4230077df42`

**重要**: `.dev.vars` ファイルにシークレットを書き出さないこと。AIエージェントが `Read` ツールで読み取れてしまうため。

## コーディング規約

### TanStack Start

- データ取得には `createServerFn` + route `loader` を使い、`useEffect` + `fetch` は避ける
- server function ファイルは `.functions.ts` サフィックスを使う
- `Date.now()` 等の不安定な値は loader で生成してハイドレーション不一致を防ぐ
- クライアント専用コンポーネントは `lazy` + `Suspense` で遅延読み込み
- 入力バリデーションには `inputValidator` を使う（v1.167+）

### テスト規約

**共通ルール**:
- テストケース名（`describe` / `it` / `test`）は **日本語** で記述する
- テストは **AAA パターン**（Arrange → Act → Assert）で構造化する
  - コメントで `// Arrange` `// Act` `// Assert` を明記する
- ファイル名は `*.test.ts` / `*.test.tsx` を使用する

**Vitest（単体テスト・統合テスト）**:
- `apps/web`: UI コンポーネント、server functions、ユーティリティのテスト
- `apps/worker`: API ハンドラ、通知ロジック、DB クエリのテスト
- `packages/shared`: 型定義・ユーティリティのテスト
- 実行: `pnpm test`（各ワークスペースで実行）

**Playwright（E2E テスト）**:
- `apps/web` のユーザーフローをブラウザで検証する
- テストファイルは `apps/web/e2e/` ディレクトリに配置
- 実行: `cd apps/web && pnpm test:e2e`

## インストール済みスキル

| スキル | パス | 用途 |
|--------|------|------|
| tanstack-start-best-practices | `.claude/skills/tanstack-start-best-practices` | TanStack Start のベストプラクティス（server functions, SSR, middleware, 認証, デプロイ） |
