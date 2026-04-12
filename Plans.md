# 1ユーザー複数地区対応 Plans.md

作成日: 2026-04-12

---

## Phase 1: DB設計変更（中間テーブル導入）

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 1.1 | `user_regions` 中間テーブルを作成するマイグレーション SQL を追加 | `migrations/0005_user_regions.sql` が存在し、CREATE TABLE + INDEX が定義されている | - | cc:完了 |
| 1.2 | 既存 `users.region_id` データを `user_regions` に移行する INSERT 文をマイグレーションに含める | マイグレーション実行後、既存ユーザーの region_id が user_regions に移行されている | 1.1 | cc:完了 |
| 1.3 | ローカル D1 でマイグレーション実行確認 | `wrangler d1 migrations apply` がエラーなく完了する | 1.2 | cc:完了 |

## Phase 2: 共有型定義の更新

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 2.1 | `packages/shared` の `User` 型を更新（`regionId` → `regionIds: string[]`） | 型定義が更新され `pnpm check` が通る | Phase 1 | cc:完了 |
| 2.2 | `UserRegion` 型を `packages/shared` に追加 | 中間テーブルに対応する型が定義されている | 2.1 | cc:完了 |

## Phase 3: Worker API エンドポイント追加

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 3.1 | `GET /api/users/:userId/regions` — ユーザーの登録済み地区一覧を返す | API が正しい JSON を返し、Vitest テストが pass | Phase 2 | cc:完了 |
| 3.2 | `POST /api/users/:userId/regions` — 地区を追加（上限2件バリデーション付き） | 2件超の登録で 400 エラー、正常時は 201 を返す。Vitest テストが pass | 3.1 | cc:完了 |
| 3.3 | `DELETE /api/users/:userId/regions/:regionId` — 地区を解除 | 削除後に GET で該当地区が含まれない。Vitest テストが pass | 3.1 | cc:完了 |

## Phase 4: 通知ロジック修正（scheduler）

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 4.1 | `scheduler.ts` のクエリを `user_regions` JOIN に変更 | ユーザーの全登録地区のスケジュールを取得できる。Vitest テストが pass | Phase 3 | cc:完了 |
| 4.2 | 通知メッセージを複数地区対応フォーマットに変更 | 2地区登録時に FeaturePlan.md の通知メッセージ例と同等の出力になる。Vitest テストが pass | 4.1 | cc:完了 |

## Phase 5: Web フロントエンド（地区選択UI）

| Task | 内容 | DoD | Depends | Status |
|------|------|-----|---------|--------|
| 5.1 | マイページに地区選択コンポーネントを追加 | 地区一覧が表示され、追加・削除操作ができる | Phase 3 | cc:完了 |
| 5.2 | 地区選択 UI と Worker API を接続 | フロントエンドから地区追加/削除が実行でき、結果が反映される。E2E テストが pass | 5.1 | cc:完了 |
