import RegionTabs from './RegionTabs'
import type { Region } from '../lib/regions.functions'

interface PageHeaderProps {
  title: string
  regions: Region[]
  selectedRegionId: string
  onRegionChange: (regionId: string) => void
}

export default function PageHeader({
  title,
  regions,
  selectedRegionId,
  onRegionChange,
}: PageHeaderProps) {
  return (
    <>
      <h2 className="text-xl font-bold">{title}</h2>
      <RegionTabs
        regions={regions}
        selectedRegionId={selectedRegionId}
        onRegionChange={onRegionChange}
      />
    </>
  )
}
