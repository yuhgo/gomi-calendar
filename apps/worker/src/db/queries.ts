export async function getSchedulesByDate(db: D1Database, regionId: string, date: string) {
  return db
    .prepare(
      `SELECT gs.date, gt.name, gt.color
       FROM garbage_schedules gs
       JOIN garbage_types gt ON gs.garbage_type_id = gt.id
       WHERE gs.region_id = ? AND gs.date = ?
       ORDER BY gt.name`,
    )
    .bind(regionId, date)
    .all()
}

export async function getUsersWithNotification(db: D1Database) {
  return db
    .prepare(
      `SELECT u.id, u.line_user_id, u.region_id, r.name as region_name, r.calendar_url
       FROM users u
       JOIN regions r ON u.region_id = r.id
       WHERE u.notify_enabled = 1`,
    )
    .all()
}

export async function insertNotificationLog(
  db: D1Database,
  id: string,
  userId: string,
  status: "success" | "failure",
  message: string,
) {
  return db
    .prepare(
      `INSERT INTO notification_logs (id, user_id, status, message) VALUES (?, ?, ?, ?)`,
    )
    .bind(id, userId, status, message)
    .run()
}

export async function getRegionById(db: D1Database, regionId: string) {
  return db
    .prepare(`SELECT * FROM regions WHERE id = ?`)
    .bind(regionId)
    .first()
}

export async function upsertGarbageSchedules(
  db: D1Database,
  schedules: Array<{
    id: string
    regionId: string
    garbageTypeId: string
    date: string
  }>,
) {
  const stmt = db.prepare(
    `INSERT OR REPLACE INTO garbage_schedules (id, region_id, garbage_type_id, date)
     VALUES (?, ?, ?, ?)`,
  )

  const batch = schedules.map((s) =>
    stmt.bind(s.id, s.regionId, s.garbageTypeId, s.date),
  )

  return db.batch(batch)
}
