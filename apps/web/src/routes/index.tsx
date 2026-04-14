import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { getMultiDaySchedules } from '../lib/schedules.functions'
import { getRegions } from '../lib/regions.functions'
import GarbageCard from '../components/GarbageCard'
import RegionTabs from '../components/RegionTabs'

const DEFAULT_REGION = 'odawara-aratama'

function toDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { regionId?: string } => ({
    regionId: (search.regionId as string) || undefined,
  }),
  loaderDeps: ({ search }) => ({ regionId: search.regionId || DEFAULT_REGION }),
  loader: async ({ deps }) => {
    const now = new Date()
    const dates = [0, 1, 2].map((offset) => {
      const d = new Date(now)
      d.setDate(d.getDate() + offset)
      return toDateString(d)
    })

    const [results, regions] = await Promise.all([
      getMultiDaySchedules({
        data: { regionId: deps.regionId, dates },
      }),
      getRegions(),
    ])

    return { results, regions, regionId: deps.regionId }
  },
  component: Home,
})

function Home() {
  const { results, regions, regionId } = Route.useLoaderData()
  const navigate = useNavigate()
  const labels = ['今日', '明日', '明後日']

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">ごみ出し情報</h2>
      <RegionTabs
        regions={regions}
        selectedRegionId={regionId}
        onRegionChange={(newRegionId) => {
          navigate({ to: '/', search: { regionId: newRegionId } })
        }}
      />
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
