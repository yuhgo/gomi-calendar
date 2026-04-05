import { createFileRoute } from '@tanstack/react-router'
import {
  getMultiDaySchedules,
  type GarbageSchedule,
} from '../lib/schedules.functions'
import GarbageCard from '../components/GarbageCard'

const DEFAULT_REGION = 'odawara-aratama'

function toDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const Route = createFileRoute('/')({
  loader: async () => {
    const now = new Date()
    const dates = [0, 1, 2].map((offset) => {
      const d = new Date(now)
      d.setDate(d.getDate() + offset)
      return toDateString(d)
    })

    const results = await getMultiDaySchedules({
      data: { regionId: DEFAULT_REGION, dates },
    })

    return { results }
  },
  component: Home,
})

function Home() {
  const { results } = Route.useLoaderData()
  const labels = ['今日', '明日', '明後日']

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">ごみ出し情報</h2>
      {results.map((r, i) => (
        <GarbageCard
          key={r.date}
          label={labels[i]}
          date={r.date}
          schedules={r.schedules}
        />
      ))}
    </div>
  )
}
