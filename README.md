# LocalLens

**Point your camera at anything. Uncover the truth.**

LocalLens is a mobile AR app that uses AI and live web research to reveal urban legends, creepy documented reports, and hidden object hacks about whatever you're looking at. Scan a chair, an elevator, a fire hydrant — and get a classified-intel-style briefing grounded in real sources.

---

## Features

- **Three-phase AI pipeline** — GPT-4o-mini identifies the object, Wikipedia + DuckDuckGo provide real context, GPT-5.2 generates a grounded analysis
- **Three revelation types** — Urban Legend, Creepy Report, or Object Hack, chosen based on what the scene evokes
- **Illustrated AR overlay** — SVG-based overlay with type-specific icons, gradient glow bar, and confidence indicator
- **Live scan mode** — Continuous auto-scan loop with a 9-second display window, animated neon border, pulsing viewfinder corners, and a countdown bar
- **Type-specific haptics** — Different haptic patterns for each detection type on iOS/Android
- **Scan history** — Persistent scan log (up to 30 entries) stored locally with AsyncStorage
- **Save to gallery** — Save any scan as a personal layer with photo, title, and content
- **Share** — One-tap share with formatted tagline
- **Error handling** — Clear error banners for camera failures, API errors, and web preview limitations — no silent fallbacks or mock data

---

## Stack

### Mobile App (`artifacts/locallens`)
- [Expo](https://expo.dev) / React Native
- Expo Camera, Expo Haptics, Expo Router (file-based routing)
- React Native Animated (native driver on device, JS driver on web)
- AsyncStorage for scan history persistence
- React Native SVG for illustrated overlay icons

### API Server (`artifacts/api-server`)
- Node.js + Express + TypeScript
- [OpenAI](https://openai.com) GPT-4o-mini (object identification) + GPT-5.2 (grounded generation)
- Wikipedia `action=query` API (free, no key required)
- DuckDuckGo Instant Answers API (free, no key required)
- In-memory research cache (10-minute TTL)
- Pino structured logging

---

## API Endpoints

All routes are mounted under `/api`.

### `GET /api/locallens/skills`
Returns the skills manifest describing all available endpoints.

### `POST /api/locallens/analyze`
Three-phase analysis pipeline. Accepts a base64-encoded JPEG image, returns a typed analysis.

**Request**
```json
{ "image": "<base64 JPEG string>" }
```

**Response**
```json
{
  "title": "Busby's Death Chair — 63 Verified Deaths",
  "content": "...",
  "type": "urban_legend",
  "confidence": 0.91,
  "tags": ["cursed", "england", "wwii", "museum"],
  "_meta": {
    "objectName": "wooden chair",
    "webResearch": {
      "wikiTitle": "Thomas Busby",
      "wikiUrl": "https://en.wikipedia.org/wiki/Thomas_Busby",
      "hasDDG": true
    }
  }
}
```

**Types:** `urban_legend` | `scary` | `hack`

**Errors:**
- `400` — image missing
- `422` — AI returned unparseable response
- `500` — pipeline failure

### `POST /api/locallens/research`
On-demand web research for any topic. Results cached for 10 minutes.

**Request**
```json
{ "topic": "elevator" }
```

**Response**
```json
{
  "objectName": "elevator",
  "wiki": { "title": "...", "extract": "...", "url": "..." },
  "ddg": { "abstract": "...", "source": "Wikipedia", "relatedTopics": [...] },
  "hasContext": true
}
```

---

## Architecture

```
locallens/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx       # Camera screen — capture, live mode, error handling
│   │   └── gallery.tsx     # Saved layers gallery
│   └── _layout.tsx         # Root layout + providers
├── components/
│   ├── AROverlay.tsx        # Illustrated SVG overlay with countdown bar
│   ├── AddLayerSheet.tsx    # Save-to-gallery bottom sheet
│   └── ScanHistorySheet.tsx # Scan history bottom sheet
├── context/
│   ├── CameraContext.tsx    # Camera capture state + analyzeScene()
│   ├── LayersContext.tsx    # Saved layers (AsyncStorage)
│   └── ScanHistoryContext.tsx # Scan history (AsyncStorage, max 30)
└── constants/
    └── colors.ts            # Design tokens

api-server/
└── src/
    ├── routes/locallens.ts  # All three endpoints + three-phase pipeline
    └── utils/webResearch.ts # Wikipedia + DuckDuckGo research utility
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- pnpm 9+
- Expo Go app on iOS or Android (for real camera scanning)
- OpenAI API key

### Environment Variables

Set these in your environment or a `.env` file at the workspace root:

```
OPENAI_API_KEY=sk-...
REPLIT_DEV_DOMAIN=your-domain.replit.dev   # set automatically on Replit
```

### Install & Run

```bash
# Install dependencies
pnpm install

# Start the API server
pnpm --filter @workspace/api-server run dev

# Start the Expo app
pnpm --filter @workspace/locallens run dev
```

Scan the QR code in the terminal with Expo Go to open the app on your device.

### Web Preview

The web preview shows the full scanner UI with correct error states. Real camera scanning requires Expo Go on iOS or Android — the app will display a clear notice on web and show error banners if scanning is attempted.

---

## Detection Pipeline

```
User taps scan
      │
      ▼
Phase 1 — Vision ID (gpt-4o-mini)
  Identifies the primary object in the frame
      │
      ▼
Phase 2 — Web Research (parallel)
  Wikipedia action=query  ──┐
  DuckDuckGo Instant Ans  ──┤──▶ Research context (cached 10 min)
      │
      ▼
Phase 3 — Grounded Generation (gpt-5.2)
  System prompt + real web context → typed analysis JSON
      │
      ▼
AR Overlay displayed on device
```

---

## Live Scan Mode

Tap the radio icon to activate continuous scanning:

- Auto-captures every ~9 seconds
- Results auto-dismiss after the countdown bar completes
- 1.5-second pause between scans
- Neon green border pulses around the screen while active
- Tap pause to stop; overlay dismisses immediately

---

## License

MIT
