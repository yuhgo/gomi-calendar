-- 0006_drop-users-region-id.sql
-- user_regions 中間テーブルへの移行完了に伴い、旧 users.region_id カラムを廃止

DROP INDEX IF EXISTS idx_users_region;
ALTER TABLE users DROP COLUMN region_id;
