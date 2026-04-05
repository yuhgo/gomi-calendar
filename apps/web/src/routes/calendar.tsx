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
  Spinner,
  Surface,
} from '@heroui/react'
import { today, getLocalTimeZone } from '@internationalized/date'
import type { DateValue } from '@internationalized/date'
import { fetchSchedules, type GarbageSchedule } from '../lib/api'
import GarbageCard from '../components/GarbageCard'

const DEFAULT_REGION = 'odawara-aratama'

export const Route = createFileRoute('/calendar')({ component: CalendarPage })

function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState<DateValue>(
    today(getLocalTimeZone()),
  )
  const [schedules, setSchedules] = useState<GarbageSchedule[]>([])
  const [loading, setLoading] = useState(false)

  const dateStr = `${selectedDate.year}-${String(selectedDate.month).padStart(2, '0')}-${String(selectedDate.day).padStart(2, '0')}`

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await fetchSchedules(DEFAULT_REGION, dateStr)
        setSchedules(result)
      } catch (e) {
        console.error(e)
        setSchedules([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [dateStr])

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">カレンダー</h2>

      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <Surface className="rounded-xl p-4 shadow-md">
          <Calendar
            value={selectedDate}
            onChange={setSelectedDate}
          >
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
          {loading ? (
            <Spinner />
          ) : (
            <GarbageCard
              label="選択した日"
              date={dateStr}
              schedules={schedules}
            />
          )}
        </div>
      </div>
    </div>
  )
}
