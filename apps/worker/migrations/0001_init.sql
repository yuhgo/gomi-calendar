-- Migration number: 0001 	 2026-03-30T09:03:36.002Z

-- 地域マスタ
CREATE TABLE regions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  calendar_url TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ごみ種類マスタ
CREATE TABLE garbage_types (
  id TEXT PRIMARY KEY,
  region_id TEXT NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#888888'
);

CREATE INDEX idx_garbage_types_region ON garbage_types(region_id);

-- ごみ収集スケジュール
CREATE TABLE garbage_schedules (
  id TEXT PRIMARY KEY,
  region_id TEXT NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  garbage_type_id TEXT NOT NULL REFERENCES garbage_types(id) ON DELETE CASCADE,
  date TEXT NOT NULL -- YYYY-MM-DD
);

CREATE INDEX idx_garbage_schedules_region_date ON garbage_schedules(region_id, date);
CREATE INDEX idx_garbage_schedules_date ON garbage_schedules(date);

-- ユーザー
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  region_id TEXT NOT NULL REFERENCES regions(id),
  line_user_id TEXT NOT NULL UNIQUE,
  notify_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_users_region ON users(region_id);

-- 通知ログ
CREATE TABLE notification_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL CHECK (status IN ('success', 'failure')),
  message TEXT NOT NULL
);

CREATE INDEX idx_notification_logs_user ON notification_logs(user_id);
CREATE INDEX idx_notification_logs_sent_at ON notification_logs(sent_at);
