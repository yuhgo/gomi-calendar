import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectPopover,
  ListBox,
  ListBoxItem,
} from '@heroui/react'
import type { Region } from '../lib/regions.functions'

interface RegionSelectorProps {
  regions: Region[]
  selectedRegionId: string
  onRegionChange: (regionId: string) => void
}

export default function RegionSelector({
  regions,
  selectedRegionId,
  onRegionChange,
}: RegionSelectorProps) {
  return (
    <Select
      aria-label="地区を選択"
      selectedKey={selectedRegionId}
      onSelectionChange={(key) => {
        if (key) {
          onRegionChange(String(key))
        }
      }}
      className="max-w-xs"
    >
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectPopover>
        <ListBox>
          {regions.map((region) => (
            <ListBoxItem key={region.id} id={region.id}>
              {region.name}
            </ListBoxItem>
          ))}
        </ListBox>
      </SelectPopover>
    </Select>
  )
}
