-- 0005_user_regions.sql
-- ユーザーと地区の多対多リレーション用の中間テーブルを作成

CREATE TABLE user_regions (
  user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  region_id TEXT NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, region_id)
);

CREATE INDEX idx_user_regions_user ON user_regions(user_id);
CREATE INDEX idx_user_regions_region ON user_regions(region_id);

-- 既存の users.region_id データを user_regions に移行
INSERT INTO user_regions (user_id, region_id)
SELECT id, region_id FROM users WHERE region_id IS NOT NULL;
