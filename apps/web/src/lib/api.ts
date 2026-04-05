const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8788'

export interface GarbageSchedule {
  date: string
  name: string
  color: string
}

export interface Region {
  id: string
  name: string
  calendar_url: string
}

export async function fetchRegions(): Promise<Region[]> {
  const res = await fetch(`${API_BASE}/api/regions`)
  return res.json()
}

export async function fetchSchedules(
  regionId: string,
  date: string,
): Promise<GarbageSchedule[]> {
  const res = await fetch(
    `${API_BASE}/api/regions/${regionId}/schedules?date=${date}`,
  )
  return res.json()
}
