import type { GarbageSchedule } from '../lib/api'
import { formatDateJp } from '../lib/date'

interface GarbageCardProps {
  label: string
  date: string
  schedules: GarbageSchedule[]
}

export default function GarbageCard({ label, date, schedules }: GarbageCardProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-3 flex items-baseline gap-2">
        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {label}
        </span>
        <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
          {formatDateJp(date)}
        </span>
      </div>

      {schedules.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {schedules.map((s) => (
            <span
              key={s.name}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium"
              style={{
                backgroundColor: `${s.color}20`,
                color: s.color,
                border: `1px solid ${s.color}40`,
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.name}
            </span>
          ))}
        </div>
      ) : (
        <p className="m-0 text-sm text-gray-400 dark:text-gray-500">
          ごみ収集はありません
        </p>
      )}
    </div>
  )
}
