export const DEFAULT_REGION = 'odawara-aratama'

export function validateRegionSearch(
  search: Record<string, unknown>,
): { regionId?: string } {
  return { regionId: (search.regionId as string) || undefined }
}
