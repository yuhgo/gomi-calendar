# FeaturePlan: ごみカレンダー マルチユーザー対応

## 背景

現状は単一ユーザー向けの構成で、ユーザー登録UIや認証がなく、DBへの手動INSERTが必要。
1ユーザー = 1地区の固定で、複数地区のごみ情報を受け取ることができない。

---

## Feature 1: LINE LIFF ログインによるアカウント認証

### 概要

LINE LIFF（LINE Front-end Framework）上でLINEログインを行い、ユーザーを自動登録・認証する。
LIFFアプリとしてWebフロントエンドを動かすことで、LINE内ブラウザからシームレスにアクセスできる。

### 現状

- 認証なし。ユーザーは手動でDBにINSERT
- LINE Messaging APIのプッシュ通知のみ（Webhook未実装）
- Webフロントエンドは地区がハードコード（`DEFAULT_REGION = 'odawara-aratama'`）

### やること

- [ ] LINE Developers ConsoleでLIFFアプリを作成（LIFFエンドポイントURL設定）
- [ ] `apps/web` にLIFF SDKを導入（`@line/liff`）
- [ ] LIFF初期化 + `liff.getProfile()` でLINE UserIDとプロフィールを取得
- [ ] Worker APIにユーザー登録/ログインエンドポイントを追加
  - `POST /api/auth/login` — LINE UserIDで既存ユーザー検索 or 新規作成
  - レスポンスでユーザー情報（登録済み地区含む）を返す
- [ ] LIFF IDトークン検証をWorker側で実施（`https://api.line.me/oauth2/v2.1/verify`）
- [ ] `users` テーブルに `display_name` と `picture_url` カラムを追加（プロフィール表示用）
- [ ] Webフロントエンドにログイン状態管理を追加（Context or zustand）
- [ ] 未ログイン時はログイン画面、ログイン済みはマイページを表示

### DBマイグレーション

```sql
-- 0005_add_user_profile.sql
ALTER TABLE users ADD COLUMN display_name TEXT;
ALTER TABLE users ADD COLUMN picture_url TEXT;
```

### 環境変数（追加）

- `LIFF_ID` — LIFFアプリID（フロントエンド用）
- `LINE_CHANNEL_ID` — LINEログインチャネルID（IDトークン検証用）

---

## Feature 2: 1ユーザー複数地区対応（中間テーブル導入）

### 概要

`users.region_id` の1対1構造を廃止し、中間テーブル `user_regions` で多対多に変更する。
1ユーザーあたり上限2地区まで登録可能とする。

### 現状

- `users.region_id` が NOT NULL の外部キーで1地区固定
- `scheduler.ts` は `users.region_id` を直接JOINして通知対象を取得

### やること

- [ ] `user_regions` 中間テーブルを作成するマイグレーション
- [ ] `users.region_id` カラムの既存データを `user_regions` に移行
- [ ] `users.region_id` カラムを削除
- [ ] Worker APIに地区登録/解除エンドポイントを追加
  - `POST /api/users/:userId/regions` — 地区を追加（上限2件バリデーション）
  - `DELETE /api/users/:userId/regions/:regionId` — 地区を解除
  - `GET /api/users/:userId/regions` — 登録済み地区一覧
- [ ] `scheduler.ts` の通知ロジックを修正（user_regions JOINに変更）
  - ユーザーごとに登録済み全地区のスケジュールをまとめて1通で通知
- [ ] `packages/shared` の `User` 型を更新（`regionId` → `regionIds: string[]`）
- [ ] Webフロントエンドに地区選択UI（マイページ内）

### DBマイグレーション

```sql
-- 0006_user_regions.sql

-- 中間テーブル作成
CREATE TABLE user_regions (
  user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  region_id TEXT NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, region_id)
);

CREATE INDEX idx_user_regions_user ON user_regions(user_id);
CREATE INDEX idx_user_regions_region ON user_regions(region_id);

-- 既存データ移行
INSERT INTO user_regions (user_id, region_id)
SELECT id, region_id FROM users WHERE region_id IS NOT NULL;
```

> **注意**: SQLiteは `ALTER TABLE DROP COLUMN` を正式サポートしていないため、
> `users.region_id` は残しつつ参照先を `user_regions` に切り替える方針とする。
> 新規コードでは `user_regions` のみを使用する。

### 通知メッセージ例（2地区登録時）

```
ごみ出し情報

【豊川地区】
明日 4/12 (土): 燃えるごみ、紙・布類
明後日 4/13 (日): ごみ収集はありません

【新玉地区】
明日 4/12 (土): 燃えるごみ
明後日 4/13 (日): ごみ収集はありません
```

---

## Feature 3: マスターデータ管理方針

### 概要

ごみカレンダーのマスターデータ（地区・ごみ種類・収集スケジュール）は、当面は管理者がDBに直接登録する。
PDF解析によるデータ投入は、Claude Codeのスキル（skill-creator）で専用スキルを作成して対応する。

### 方針変更

- ~~GitHub Actions上のClaude CodeがPDFを解析 → Wrangler CLI経由でD1に投入~~ **廃止**
- **新方針**: `skill-creator` スキルを使って「PDF解析 → マスターデータ登録」専用スキルを作成する

### PDF解析スキルでやること

- [ ] `skill-creator` でごみカレンダーPDF解析スキルを作成
  - PDFを読み取り、地区・ごみ種類・収集日を構造化データに変換
  - 抽出したデータをD1投入用のマイグレーションSQL or Wrangler CLI コマンドとして出力
  - 年度単位（4月〜翌3月）のスケジュールを一括処理
- [ ] スキル実行は管理者がClaude Code上で手動実行（年1〜2回）

### その他の方針

- 地区の追加・修正はマイグレーションSQLで管理
- 一般ユーザーにはマスターデータの編集権限を与えない
- 将来的に管理画面を作る場合は別Featureとして切り出す

---

## 実装順序

```
Step 1: Feature 2（DB設計変更）
  └─ 中間テーブル追加 → 既存データ移行 → scheduler修正 → API追加
  └─ 理由: 認証より先にデータ構造を整えておく

Step 2: Feature 1（LIFF認証）
  └─ LIFF SDK導入 → ログインAPI → ユーザー自動登録 → 状態管理
  └─ 理由: DB構造が整った上でユーザー登録フローを作る

Step 3: Feature 1 + 2 統合
  └─ ログイン後に地区選択UIを表示 → 地区登録APIと接続
  └─ 理由: ユーザーが自分で地区を選べるようにする

Step 4: Feature 3（運用整備）
  └─ CLIスクリプト整備・ドキュメント化
```

---

## 技術的な注意点

- **LIFF IDトークンの検証はWorker側で必ず行う**（フロントエンドのみの検証はなりすまし可能）
- **SQLiteの制約**: `ALTER TABLE DROP COLUMN` が使えないため、旧カラムは残す方針
- **LINE Messaging APIの料金**: 無料プランは月200通まで。ユーザー数 × 地区数で通知数が増える点に注意
- **LIFF v2を使用**: v1は非推奨
