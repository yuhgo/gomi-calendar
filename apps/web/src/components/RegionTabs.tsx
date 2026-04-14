import { TabsRoot, TabList, Tab } from "@heroui/react"
import type { Region } from "../lib/regions.functions"

interface RegionTabsProps {
  regions: Region[]
  selectedRegionId: string
  onRegionChange: (regionId: string) => void
}

export default function RegionTabs({ regions, selectedRegionId, onRegionChange }: RegionTabsProps) {
  return (
    <TabsRoot selectedKey={selectedRegionId} onSelectionChange={(key) => { onRegionChange(String(key)) }}>
      <TabList>
        {regions.map((region) => (
          <Tab
            key={region.id}
            id={region.id}
            className={`h-auto whitespace-normal py-2${
              region.id === selectedRegionId
                ? ' bg-white text-foreground shadow-sm'
                : ''
            }`}
          >
            {region.name.includes(' ')
              ? <span className="flex flex-col items-center leading-tight">
                  <span className="text-[10px] text-muted">{region.name.split(' ')[0]}</span>
                  <span>{region.name.split(' ').slice(1).join(' ')}</span>
                </span>
              : region.name
            }
          </Tab>
        ))}
      </TabList>
    </TabsRoot>
  )
}
