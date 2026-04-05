import { createServerFn } from '@tanstack/react-start'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8788'

export interface GarbageSchedule {
  date: string
  name: string
  color: string
}

export const getSchedules = createServerFn()
  .inputValidator((input: { regionId: string; date: string }) => input)
  .handler(async ({ data }) => {
    const res = await fetch(
      `${API_BASE}/api/regions/${data.regionId}/schedules?date=${data.date}`,
    )
    if (!res.ok) {
      throw new Error(`Failed to fetch schedules: ${res.status}`)
    }
    return (await res.json()) as GarbageSchedule[]
  })

export const getMultiDaySchedules = createServerFn()
  .inputValidator(
    (input: { regionId: string; dates: string[] }) => input,
  )
  .handler(async ({ data }) => {
    const results = await Promise.all(
      data.dates.map(async (date) => {
        const res = await fetch(
          `${API_BASE}/api/regions/${data.regionId}/schedules?date=${date}`,
        )
        if (!res.ok) return { date, schedules: [] as GarbageSchedule[] }
        const schedules = (await res.json()) as GarbageSchedule[]
        return { date, schedules }
      }),
    )
    return results
  })
