# Discord Bot 通知対応 Plans.md

作成日: 2026-04-14

## 背景・目的

現在の通知はLINE Messaging APIのみ対応しているが、Discord Botでも通知を受け取れるようにする。
同時に、LINE依存の命名（`line_user_id` 等）を汎用的な名前に変更し、将来的に他のプロバイダーも追加しやすい設計にする。

### 技術選定

- **Discord通知**: Discord Bot API（REST API の `POST /channels/{channelId}/messages` または DM）
- **DB設計**: `users.line_user_id` → `users.provider` + `users.provider_user_id` に分離
- **プロバイダー切り替え**: `NotificationProvider` インターフェースはそのまま活用

### 開発アプローチ

**テスト駆動**: Vitest で DiscordProvider の単体テスト、scheduler のプロバイダー切り替えロジックのテストを先に書く。

---

## Phase 1: DB スキーマの汎用化

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 1.1 | マイグレーション `0007_multi-provider.sql` を作成。`users` テーブルに `provider TEXT NOT NULL DEFAULT 'line'` と `provider_user_id TEXT NOT NULL DEFAULT ''` カラムを追加し、既存の `line_user_id` の値を `provider_user_id` にコピー。その後 `line_user_id` カラムを DROP する | マイグレーション SQL が存在し、`wrangler d1 migrations apply` でエラーなく適用できる | - | cc:完了 |
| 1.2 | `packages/shared/src/types/user.ts` の `User` 型を更新。`lineUserId` → `provider` + `providerUserId` に変更 | 型定義が更新され、`pnpm check` がエラーなく通る | 1.1 | cc:完了 |

## Phase 2: DiscordProvider 実装

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 2.1 | `apps/worker/src/providers/discord.ts` を作成。`NotificationProvider` インターフェースを実装し、Discord Bot API でDMメッセージを送信する | `DiscordProvider` クラスが存在し、`send(userId, message)` が Discord API を呼び出す | Phase 1 | cc:完了 |
| 2.2 | DiscordProvider の Vitest 単体テストを作成。fetch をモックして正常系・エラー系をテスト | テストが存在し `pnpm test` で pass する | 2.1 | cc:完了 |

## Phase 3: scheduler のマルチプロバイダー対応

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 3.1 | `scheduler.ts` を修正。ユーザーの `provider` フィールドに応じて `LineProvider` / `DiscordProvider` を切り替えて通知を送信する。DB クエリの `line_user_id` → `provider_user_id` に変更 | ユーザーの provider が `line` なら LINE、`discord` なら Discord で通知が送られる | Phase 2 | cc:完了 |
| 3.2 | scheduler のマルチプロバイダー切り替えロジックの Vitest テストを作成 | テストが存在し `pnpm test` で pass する | 3.1 | cc:完了 |

## Phase 4: Worker エントリポイント更新

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 4.1 | `apps/worker/src/index.ts` の `Bindings` 型に `DISCORD_BOT_TOKEN` を追加。`scheduled` ハンドラーで両トークンを `handleScheduledNotification` に渡す | 型エラーなし。`pnpm check` が通る | Phase 3 | cc:完了 |

## Phase 5: ドキュメント更新

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 5.1 | `AGENTS.md` の環境変数セクションに `DISCORD_BOT_TOKEN` を追加。DB テーブル構成の `users` カラム説明を更新 | AGENTS.md が最新の実装を反映している | Phase 4 | cc:完了 |
