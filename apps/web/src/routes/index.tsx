import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { fetchSchedules, type GarbageSchedule } from '../lib/api'
import { toDateString, getToday, addDays } from '../lib/date'
import GarbageCard from '../components/GarbageCard'

const DEFAULT_REGION = 'odawara-aratama'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const today = getToday()
  const tomorrow = addDays(today, 1)
  const dayAfter = addDays(today, 2)

  const todayStr = toDateString(today)
  const tomorrowStr = toDateString(tomorrow)
  const dayAfterStr = toDateString(dayAfter)

  const [todaySchedules, setTodaySchedules] = useState<GarbageSchedule[]>([])
  const [tomorrowSchedules, setTomorrowSchedules] = useState<GarbageSchedule[]>([])
  const [dayAfterSchedules, setDayAfterSchedules] = useState<GarbageSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [t, tm, da] = await Promise.all([
          fetchSchedules(DEFAULT_REGION, todayStr),
          fetchSchedules(DEFAULT_REGION, tomorrowStr),
          fetchSchedules(DEFAULT_REGION, dayAfterStr),
        ])
        setTodaySchedules(t)
        setTomorrowSchedules(tm)
        setDayAfterSchedules(da)
      } catch (e) {
        setError('データの取得に失敗しました')
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [todayStr, tomorrowStr, dayAfterStr])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-gray-400">読み込み中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
        ごみ出し情報
      </h2>
      <GarbageCard label="今日" date={todayStr} schedules={todaySchedules} />
      <GarbageCard label="明日" date={tomorrowStr} schedules={tomorrowSchedules} />
      <GarbageCard label="明後日" date={dayAfterStr} schedules={dayAfterSchedules} />
    </div>
  )
}
