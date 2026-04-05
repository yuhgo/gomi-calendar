import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import {
  Calendar,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeader,
  CalendarHeaderCell,
  CalendarHeading,
  CalendarNavButton,
  CalendarCell,
  Surface,
} from '@heroui/react'
import { today, getLocalTimeZone } from '@internationalized/date'
import type { DateValue } from '@internationalized/date'
import {
  getSchedules,
  type GarbageSchedule,
} from '../lib/schedules.functions'
import GarbageCard from '../components/GarbageCard'

const DEFAULT_REGION = 'odawara-aratama'

function dateValueToString(d: DateValue): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
}

export const Route = createFileRoute('/calendar')({
  loader: async () => {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    const todayStr = `${y}-${m}-${d}`

    const schedules = await getSchedules({
      data: { regionId: DEFAULT_REGION, date: todayStr },
    })

    return { initialDate: todayStr, initialSchedules: schedules }
  },
  component: CalendarPage,
})

function CalendarPage() {
  const { initialDate, initialSchedules } = Route.useLoaderData()

  const [selectedDate, setSelectedDate] = useState<DateValue>(
    today(getLocalTimeZone()),
  )
  const [schedules, setSchedules] =
    useState<GarbageSchedule[]>(initialSchedules)
  const [loading, setLoading] = useState(false)

  const dateStr = dateValueToString(selectedDate)

  useEffect(() => {
    // 初期表示はloaderデータを使うのでスキップ
    if (dateStr === initialDate) return

    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const result = await getSchedules({
          data: { regionId: DEFAULT_REGION, date: dateStr },
        })
        if (!cancelled) setSchedules(result)
      } catch (e) {
        console.error(e)
        if (!cancelled) setSchedules([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [dateStr, initialDate])

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">カレンダー</h2>

      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <Surface className="rounded-xl p-4 shadow-md">
          <Calendar value={selectedDate} onChange={setSelectedDate}>
            <CalendarHeader>
              <CalendarNavButton slot="previous" />
              <CalendarHeading />
              <CalendarNavButton slot="next" />
            </CalendarHeader>
            <CalendarGrid>
              <CalendarGridHeader>
                {(day) => <CalendarHeaderCell>{day}</CalendarHeaderCell>}
              </CalendarGridHeader>
              <CalendarGridBody>
                {(date) => <CalendarCell date={date} />}
              </CalendarGridBody>
            </CalendarGrid>
          </Calendar>
        </Surface>

        <div className="w-full flex-1">
          <GarbageCard
            label="選択した日"
            date={dateStr}
            schedules={schedules}
            loading={loading}
          />
        </div>
      </div>
    </div>
  )
}
