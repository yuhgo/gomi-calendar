import { TabsRoot, TabList, Tab } from "@heroui/react"
import type { Region } from "../lib/regions.functions"

type Props = {
  regions: Region[]
  selectedRegionId: string
  onRegionChange: (regionId: string) => void
}

export default function RegionTabs({ regions, selectedRegionId, onRegionChange }: Props) {
  return (
    <TabsRoot selectedKey={selectedRegionId} onSelectionChange={(key) => { onRegionChange(String(key)) }}>
      <TabList>
        {regions.map((region) => (
          <Tab key={region.id} id={region.id}>{region.name}</Tab>
        ))}
      </TabList>
    </TabsRoot>
  )
}
