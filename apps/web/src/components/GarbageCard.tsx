import { Card, CardContent, Chip, Spinner } from '@heroui/react'
import type { GarbageSchedule } from '../lib/schedules.functions'
import { formatDateJp } from '../lib/date'

interface GarbageCardProps {
  label: string
  date: string
  schedules: GarbageSchedule[]
  loading?: boolean
}

export default function GarbageCard({
  label,
  date,
  schedules,
  loading = false,
}: GarbageCardProps) {
  return (
    <Card shadow="sm">
      <CardContent className="gap-3 p-4">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-medium text-foreground-500">
            {label}
          </span>
          <span className="text-lg font-bold">{formatDateJp(date)}</span>
        </div>

        {loading ? (
          <div className="flex justify-center py-2">
            <Spinner size="sm" />
          </div>
        ) : schedules.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {schedules.map((s) => (
              <Chip
                key={s.name}
                variant="flat"
                style={{
                  backgroundColor: `${s.color}20`,
                  color: s.color,
                  borderColor: `${s.color}40`,
                }}
              >
                <span className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </span>
              </Chip>
            ))}
          </div>
        ) : (
          <p className="m-0 text-sm text-foreground-400">
            ごみ収集はありません
          </p>
        )}
      </CardContent>
    </Card>
  )
}
