# Gomi Calendar - Project Overview

## Purpose
Garbage collection calendar app - displays pickup schedules and related information

## Tech Stack
- Frontend: TanStack Start (React-based full-stack framework), TypeScript
- Backend: Hono (lightweight web framework for Cloudflare Workers)
- Database: D1 (SQLite on Cloudflare Workers)
- Package Manager: pnpm@10.33.0
- Node.js: >=20

## Project Structure
- `apps/web/` - Frontend (TanStack Start)
  - `src/routes/` - Route definitions
  - `src/components/` - React components
  - `src/lib/` - Utilities
  - `src/router.tsx` - Router configuration
  - `src/routeTree.gen.ts` - Generated route tree (TanStack Router)
  
- `apps/worker/` - Backend (Hono API on Cloudflare Workers)
  - `src/` - API endpoints
  - `migrations/` - D1 database migrations
  - `.dev.vars` - Local environment variables

## Key Investigation Points
1. Top page and calendar page routes/loaders
2. Data fetching patterns (server functions vs API calls)
3. "ゴミ収集はありません" message display locations
4. API endpoints for schedule retrieval
5. Data sources: D1, mock data, or hardcoded
