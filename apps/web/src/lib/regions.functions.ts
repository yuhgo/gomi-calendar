import { createServerFn } from '@tanstack/react-start'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8788'

export interface Region {
  id: string
  name: string
  calendar_url: string
}

export const getRegions = createServerFn().handler(async () => {
  const res = await fetch(`${API_BASE}/api/regions`)
  if (!res.ok) {
    throw new Error(`Failed to fetch regions: ${res.status}`)
  }
  return (await res.json()) as Region[]
})
