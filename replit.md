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

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing (10mb limit for image payloads), routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/locallens.ts` handles AI scene analysis
- Depends on: `@workspace/db`, `@workspace/api-zod`, `@workspace/integrations-openai-ai-server`

Key API endpoint:
- `POST /api/locallens/analyze` — accepts base64 image, returns Hawaiian legend/fact/story via GPT-4o vision

### `artifacts/locallens` (`@workspace/locallens`)

LocalLens AR Explorer — mobile app built with Expo/React Native.

**Screens:**
- `app/(tabs)/index.tsx` — Camera screen with AR overlay, scan button, real-time analysis
- `app/(tabs)/gallery.tsx` — Discoveries gallery with filtering (All/Legends/Facts/Mine)

**Context:**
- `context/LayersContext.tsx` — AR layers state management with AsyncStorage persistence + Hawaii seed data
- `context/CameraContext.tsx` — Camera capture and scene analysis state

**Components:**
- `components/AROverlay.tsx` — AR-style floating overlay with animations and particle effects
- `components/LayerCard.tsx` — Discovery card for gallery view
- `components/AddLayerSheet.tsx` — Modal for creating user AR layers
- `components/LayerDetailModal.tsx` — Full detail view for a layer

**Colors:** `constants/colors.ts` — Hawaiian tropical palette (ocean blues, sunset oranges, palm greens)

### `lib/integrations-openai-ai-server` (`@workspace/integrations-openai-ai-server`)

Server-side OpenAI integration using Replit AI Integrations proxy. Exports `openai` client, `generateImageBuffer`, `batchProcess`.

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. (Currently no custom tables — using AsyncStorage in mobile app for persistence.)

## AI Integration

Uses **Replit AI Integrations** for OpenAI access (no user API key needed, billed to Replit credits).

- `AI_INTEGRATIONS_OPENAI_BASE_URL` — auto-configured by Replit
- `AI_INTEGRATIONS_OPENAI_API_KEY` — auto-configured by Replit
- Model: `gpt-5.2` with vision for scene analysis
- System prompt: Hawaiian legends and culture focused

## Features

- Full-screen camera view (real device on iOS/Android, simulated on web)
- AI multimodal scene analysis with Hawaiian legend/fact/story generation
- AR-style overlay with animated particles, glowing scan ring
- User-created AR layers with GPS anchoring and photo attachment
- Gallery with filtering (All/Legends/Facts/Mine)
- Community discovery feed with 5 Hawaii seed layers
- Like/share functionality
- Persistent storage via AsyncStorage

## Production migrations

Handled by Replit when publishing. In development, use `pnpm --filter @workspace/db run push`.
