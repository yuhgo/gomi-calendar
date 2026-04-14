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
            className={region.id === selectedRegionId
              ? 'bg-white text-foreground shadow-sm'
              : undefined
            }
          >
            {region.name}
          </Tab>
        ))}
      </TabList>
    </TabsRoot>
  )
}
