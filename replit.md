# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Mobile**: Expo (React Native) with Expo Router

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── locallens/          # LocalLens AR Explorer mobile app (Expo)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   ├── integrations-openai-ai-server/  # OpenAI server-side integration
│   └── integrations-openai-ai-react/   # OpenAI React hooks
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request/response validation.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing (10mb limit), routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/locallens.ts` handles AI scene analysis
- Utils: `src/utils/webResearch.ts` — Wikipedia + DuckDuckGo research with 10-minute in-memory cache

Key API endpoints:
- `POST /api/locallens/analyze` — three-phase pipeline: GPT vision object ID → Wikipedia/DDG research → grounded GPT generation
- `POST /api/locallens/research` — on-demand web research for a topic string
- `GET /api/locallens/skills` — skills manifest describing all available AI capabilities

### `artifacts/locallens` (`@workspace/locallens`)

LocalLens — urban legend detector + creative object hacker mobile app (Expo/React Native).

**App:**
- `app/(tabs)/index.tsx` — Camera scanner screen with AR overlay, scan button, history button
- `app/(tabs)/gallery.tsx` — Discoveries gallery with type filtering
- `app/_layout.tsx` — Root layout with ScanHistoryProvider

**Context:**
- `context/LayersContext.tsx` — AR layers state (AsyncStorage, `@locallens_layers_v2`)
- `context/CameraContext.tsx` — Camera capture + AI analysis state
- `context/ScanHistoryContext.tsx` — Scan history (AsyncStorage, max 30, `@locallens_scan_history_v2`)

**Components:**
- `components/AROverlay.tsx` — Illustrated Elements design: SVG icons (EyeIcon/TriangleIcon/GearIcon via react-native-svg), type-specific haptics, gradient glow bar, diamond ◆ tags, icon pulse animation
- `components/ScanHistorySheet.tsx` — History modal with type pills + time-ago; tapping entry reopens that analysis
- `components/LayerCard.tsx` — Discovery card for gallery
- `components/AddLayerSheet.tsx` — Create user AR layer modal
- `components/LayerDetailModal.tsx` — Full detail view for a layer

**Colors** (`constants/colors.ts`): background `#080010`, eerieViolet `#A78BFA`, neonGreen `#00FF88`, bloodRed `#FF3B30`, violet `#7C3AED`

**Detection types**: `"hack" | "urban_legend" | "scary" | "user"`

**Haptics per type:**
- `scary` → notificationError + delayed heavy impact double-pulse
- `hack` → heavy + delayed medium
- `urban_legend` → notificationSuccess

### `lib/integrations-openai-ai-server` (`@workspace/integrations-openai-ai-server`)

Server-side OpenAI integration via Replit AI Integrations proxy. Exports `openai` client.

### `lib/db` (`@workspace/db`)

Drizzle ORM + PostgreSQL. (Mobile app uses AsyncStorage for persistence.)

## AI & Web Research Pipeline

Three-phase analysis pipeline in `POST /api/locallens/analyze`:
1. **Identify** — `gpt-4o-mini` vision call: identifies the primary object name from the image (fast, cheap)
2. **Research** — parallel Wikipedia `action=query` + DuckDuckGo Instant Answers for that object (cached 10 min, proper User-Agent)
3. **Generate** — `gpt-5.2` vision call with real web context injected into system prompt for factually grounded output

Web research sources (all free, no API keys):
- **Wikipedia API** `action=opensearch` → `action=query&prop=extracts` (with `User-Agent` header per Wikipedia policy)
- **DuckDuckGo Instant Answers** `format=json`

## Features

- Full-screen camera AR scanner
- Three-phase AI + web research pipeline (identify → crawl → generate)
- Type-specific haptics (scary/hack/urban_legend)
- Illustrated SVG overlay cards (react-native-svg, per-type icons)
- Scan history (AsyncStorage, max 30, reopenable)
- Discoveries gallery with type filtering
- User-created AR layers
- Share functionality with LocalLens tagline
- Skills manifest endpoint (`GET /api/locallens/skills`)
- On-demand web research endpoint (`POST /api/locallens/research`)

## Canvas Mockups (mockup-sandbox)

Three AR overlay design variants on canvas:
- **MinimalistText** — terminal/classified style
- **GlowParticles** — animated neon particles with scanning phase
- **Illustrated Elements** (graduated to app) — SVG icons, dot grid, corner brackets, rotating ring

## Production migrations

Handled by Replit when publishing. In development, use `pnpm --filter @workspace/db run push`.
