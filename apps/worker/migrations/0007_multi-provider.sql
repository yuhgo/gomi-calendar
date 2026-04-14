-- 0007_multi-provider.sql
-- 通知プロバイダーのマルチ対応: line_user_id を provider + provider_user_id に分離

-- provider カラムを追加（デフォルトは既存ユーザー向けに 'line'）
ALTER TABLE users ADD COLUMN provider TEXT NOT NULL DEFAULT 'line';

-- provider_user_id カラムを追加
ALTER TABLE users ADD COLUMN provider_user_id TEXT NOT NULL DEFAULT '';

-- 既存の line_user_id の値を provider_user_id にコピー
UPDATE users SET provider_user_id = line_user_id;

-- provider + provider_user_id にユニーク制約を追加
CREATE UNIQUE INDEX idx_users_provider_user ON users(provider, provider_user_id);

-- 旧カラムを削除
DROP INDEX IF EXISTS sqlite_autoindex_users_1;
ALTER TABLE users DROP COLUMN line_user_id;
