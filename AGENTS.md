# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

小田原市のごみ収集カレンダーPDFを自動取得・解析し、LINE通知で翌日・翌々日のごみ出し情報を届けるシステム。Cloudflare（Workers / Pages / D1 / R2）上で動作する。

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

```
apps/web/        → TanStack Start + React 19 + Tailwind CSS（Cloudflare Pages）
apps/worker/     → Hono API + Cloudflare Workers（D1 / R2 / Cron Triggers）
packages/shared/ → 共有型定義（GarbageType, Region, User, Notification など）
```

### データフロー

1. **PDF取得・解析**: Claude Codeの専用スキルでPDFを解析し、D1にスケジュールデータを投入
2. **通知**: Cron Trigger（毎日21:00 JST = 12:00 UTC）→ D1から翌日のスケジュール取得 → LINE Messaging APIでプッシュ通知

### PDF解析（Claude Code スキル）

ごみカレンダーPDFの解析は、`skill-creator` で作成した専用スキルが担当する。

- **実行方法**: 管理者がClaude Code上で手動実行（年1〜2回）
- **処理**: PDFを読み取り・構造化 → Wrangler CLI経由でD1に投入
- **頻度**: ごみカレンダーは年度単位（4月〜翌3月）なので年1〜2回程度
- **詳細**: `FeaturePlan.md` の Feature 3 を参照

### 通知プロバイダーパターン

`apps/worker/src/providers/types.ts` の `NotificationProvider` インターフェースを実装する形で拡張可能（現在はLINEのみ）。

### DB（Cloudflare D1 / SQLite）

マイグレーション: `apps/worker/migrations/`。主要テーブル: `regions`, `garbage_types`, `garbage_schedules`, `users`, `notification_logs`。

### 環境変数（Worker）

- `LINE_CHANNEL_ACCESS_TOKEN` — LINE通知用
- D1バインディング: `DB`、R2バインディング: `BUCKET`

### シークレット管理

シークレットは Bitwarden Secrets Manager（`bws`）で管理。bwsプロジェクトID: `e73d9e5d-d279-49b6-b8d3-b4230077df42`

**重要**: `.dev.vars` ファイルにシークレットを書き出さないこと。AIエージェントが `Read` ツールで読み取れてしまうため。

## インストール済みスキル

| スキル | パス | 用途 |
|--------|------|------|
| tanstack-start-best-practices | `.claude/skills/tanstack-start-best-practices` | TanStack Start のベストプラクティス（server functions, SSR, middleware, 認証, デプロイ） |

### TanStack Start コーディング規約

- データ取得には `createServerFn` + route `loader` を使い、`useEffect` + `fetch` は避ける
- server function ファイルは `.functions.ts` サフィックスを使う
- `Date.now()` 等の不安定な値は loader で生成してハイドレーション不一致を防ぐ
- クライアント専用コンポーネントは `lazy` + `Suspense` で遅延読み込み
- 入力バリデーションには `inputValidator` を使う（v1.167+）

## テスト規約

### 共通ルール

- テストケース名（`describe` / `it` / `test`）は **日本語** で記述する
- テストは **AAA パターン**（Arrange → Act → Assert）で構造化する
  - コメントで `// Arrange` `// Act` `// Assert` を明記する
- ファイル名は `*.test.ts` / `*.test.tsx` を使用する

### Vitest（単体テスト・統合テスト）

- **apps/web**: UI コンポーネント、server functions、ユーティリティのテスト
- **apps/worker**: API ハンドラ、通知ロジック、DB クエリのテスト
- **packages/shared**: 型定義・ユーティリティのテスト
- 実行: `pnpm test`（各ワークスペースで実行）

### Playwright（E2E テスト）

- **apps/web** のユーザーフローをブラウザで検証する
- テストファイルは `apps/web/e2e/` ディレクトリに配置
- 実行: `cd apps/web && pnpm test:e2e`
