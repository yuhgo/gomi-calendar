import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { fetchSchedules, type GarbageSchedule } from '../lib/api'
import { toDateString, formatDateJp } from '../lib/date'

const DEFAULT_REGION = 'odawara-aratama'
const DAYS = ['日', '月', '火', '水', '木', '金', '土'] as const

export const Route = createFileRoute('/calendar')({ component: Calendar })

function Calendar() {
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [scheduleMap, setScheduleMap] = useState<
    Record<string, GarbageSchedule[]>
  >({})
  const [loading, setLoading] = useState(true)

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  useEffect(() => {
    async function loadMonth() {
      setLoading(true)
      const daysInMonth = new Date(year, month + 1, 0).getDate()
      const promises: Promise<{ date: string; schedules: GarbageSchedule[] }>[] = []

      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d)
        const dateStr = toDateString(date)
        promises.push(
          fetchSchedules(DEFAULT_REGION, dateStr).then((schedules) => ({
            date: dateStr,
            schedules,
          })),
        )
      }

      const results = await Promise.all(promises)
      const map: Record<string, GarbageSchedule[]> = {}
      for (const { date, schedules } of results) {
        map[date] = schedules
      }
      setScheduleMap(map)
      setLoading(false)
    }
    loadMonth()
  }, [year, month])

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDayOfWeek = new Date(year, month, 1).getDay()

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const todayStr = toDateString(new Date())

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
        >
          ← 前月
        </button>
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          {year}年{month + 1}月
        </h2>
        <button
          onClick={nextMonth}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
        >
          翌月 →
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-gray-400">読み込み中...</div>
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 dark:border-gray-700 dark:bg-gray-700">
          {DAYS.map((day) => (
            <div
              key={day}
              className="bg-gray-100 py-2 text-center text-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400"
            >
              {day}
            </div>
          ))}

          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="bg-white dark:bg-gray-900"
            />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1
            const dateStr = toDateString(new Date(year, month, day))
            const schedules = scheduleMap[dateStr] || []
            const isToday = dateStr === todayStr

            return (
              <div
                key={day}
                className={`min-h-[80px] bg-white p-1.5 dark:bg-gray-900 ${isToday ? 'ring-2 ring-inset ring-green-500' : ''}`}
              >
                <div
                  className={`mb-1 text-xs font-medium ${isToday ? 'text-green-600 dark:text-green-400' : 'text-gray-600 dark:text-gray-400'}`}
                >
                  {day}
                </div>
                <div className="flex flex-col gap-0.5">
                  {schedules.map((s) => (
                    <div
                      key={s.name}
                      className="truncate rounded px-1 py-0.5 text-[10px] font-medium leading-tight"
                      style={{
                        backgroundColor: `${s.color}20`,
                        color: s.color,
                      }}
                    >
                      {s.name}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
