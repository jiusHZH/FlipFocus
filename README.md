# FlipFocus

CS385FZ Mobile Application Development — Final Project (2026–2027 S1) · **Team 8**

**Team Members**: Ziheng He (`24127337`), Ruijie Zeng (`24126276`), Xiang Li (`24125806`)

## Project Description

**FlipFocus** is a minimalist personal study timer and focus companion mobile application designed for university students. It pairs a physical "flip phone face-down to focus" ritual with botanical visual rewards: each completed focus session grows a subject-specific plant on the user's personal 2.5D knowledge planet, while interrupted sessions leave a small withered twig. Tapping any plant reopens the lined journal reflection card recorded for that session.

The redesigned visual system follows a calm **white and botanical-green** storybook palette with full-bleed forest illustrations, rounded paper drawers, a Focus Passport profile card, and a forest-green floating capsule navigation bar.

### Implemented Prototype Modules (5 Core Screens)

1. **Authentication (`AuthScreen`)**: Illustrated mountain-trail header with sprout emblem, segmented Login / Register drawer, client- and server-side validation, structured error feedback, secure token persistence, and a one-tap demo account helper (`demo@flipfocus.app` / `FlipFocus123!`).
2. **Flip-to-Focus Timer (`FocusScreen`)**: Scenic botanical trail canvas with floating white drawer ("What do you like to focus on now?"), subject selector, double-ring circular `Go` button, duration presets (`15m`, `25m`, `45m`, `10s Demo`), full-screen immersive plant-growth focus view, `expo-sensors` accelerometer face-down detection, 5-second pickup grace-period warning with haptic feedback, keep-awake control, non-intrusive Demo controls, and a lined journal postcard reflection modal (`POST /api/sessions`).
3. **2.5D Knowledge Planet (`PlanetScreen`)**: Interactive 2.5D botanical globe with orbital rings, layered meadows, paginated plant plots mapping real focus sessions (`monstera`, `fern`, `sprout`, `cactus`, `bonsai`, `bamboo`, plus withered twigs for interrupted sessions), and a lined journal memory card when tapping any plant.
4. **Subjects & Weekly Goals (`SubjectsScreen`)**: List-first view with weekly summary banner, per-subject plant badges and weekly progress bars, confirmation-protected deletion, and a dedicated non-auth modal CRUD form (`POST/PUT/DELETE /api/subjects`) for subject name, weekly goal minutes, green color swatches, and plant species.
5. **Garden Profile, Stats & Logs (`StatsScreen`)**: Focus Passport identity card (custom botanical avatar, tags, decorative barcode, configurable API address, and logout) paired with a forest-green segmented bar switching between **Overview** (botanical camp banner + 3x2 metric grid), **Stats** (Week / Month bar chart + subject breakdown), and **Records** (lined journal cards with inline reflection editing `PATCH /api/sessions/:id` and deletion `DELETE /api/sessions/:id`).

## Tech Stack

- **Frontend (`mobile/`)**: React Native `0.88.1` + Expo SDK `58` (`~58.0.26`) + TypeScript, `react-native-svg`, `@expo/vector-icons`, `expo-sensors`, `expo-haptics`, `expo-keep-awake`, `expo-secure-store`, `react-native-safe-area-context`
- **Backend (`server/`)**: Node.js `24` (ESM) + Express `5` + built-in `node:sqlite` (`DatabaseSync`, WAL mode & foreign keys), async `node:crypto` `scrypt` password hashing, hardened Bearer JWT auth (`HS256`), request/body validation, graceful shutdown, and `node:test` integration test suite (**25/25 passing tests**)
- **Database Schema**: Relational SQLite schema (`server/data/flipfocus.db`) with foreign-key enforcement and indexes across `users`, `subjects`, and `focus_sessions`

## Repository Structure

```text
FlipFocus/
├── docs/
│   ├── API_CONTRACT.md         # Shared REST API specification
│   ├── DESIGN_SYSTEM.md        # White-and-green visual tokens & layout guide
│   └── screenshots/            # Verified prototype web preview captures
├── mobile/                     # Expo SDK 58 + React Native + TypeScript client
│   ├── App.tsx
│   └── src/
│       ├── api/                # REST client with JWT header & error handling
│       ├── components/         # Forest, FocusCanvas, PlanetGlobe, PlantGlyph, MemoryCard, SessionPostcard, SubjectSheet, Passport, Overview, FocusCharts, Records, UI primitives
│       ├── context/            # AuthContext & DataContext
│       ├── screens/            # Auth, Focus (+ useFocusTimer), Planet, Subjects, Stats screens
│       └── utils/              # Storage fallback & formatting helpers
└── server/                     # Hardened Express 5 + SQLite REST API
    ├── src/
    │   ├── middleware/         # JWT auth guard & unified error handler
    │   ├── routes/             # auth, subjects, sessions, stats endpoints
    │   └── utils/              # validation, async scrypt password, UTC date helpers
    └── tests/                  # Automated integration & regression tests (25 tests)
```

## Installation & Running Instructions

### Prerequisites
- Node.js `>= 24` and npm
- Optional for physical device preview: Expo Go (SDK 58 compatible)

### 1. Start the Backend API (`server/`)

```bash
cd server
npm install
npm start
```

The API listens on `http://localhost:4000` by default (configurable via `PORT`, `JWT_SECRET`, and `DB_PATH` — see `server/.env.example`). Starting the server automatically seeds the idempotent demo account (`demo@flipfocus.app` / `FlipFocus123!`) with 4 subjects and 6 sample sessions.

Run backend integration & regression tests:
```bash
cd server
npm test
```

### 2. Start the Mobile App (`mobile/`)

```bash
cd mobile
npm install
npm run web          # Web preview at http://localhost:8092
# or for mobile Expo Go:
npm run start        # LAN mode (port 8091)
npm run start:tunnel # Expo Tunnel mode (port 8091)
```

To point the mobile app at a remote/tunneled backend API, set `EXPO_PUBLIC_API_URL=https://<your-api>/api` or update the API address directly inside **Stats -> API settings**.

Run frontend typecheck and web export verification:
```bash
cd mobile
npm run typecheck
npm run export:web
```

## Prototype Screenshots (Web Preview)

| Login / Register | Flip-to-Focus | Immersive Growth | Journal Postcard |
| :---: | :---: | :---: | :---: |
| ![Auth](docs/screenshots/01-auth.png) | ![Focus](docs/screenshots/02-focus.png) | ![Growing](docs/screenshots/02b-focus-growing.png) | ![Postcard](docs/screenshots/02c-focus-postcard.png) |

| 2.5D Knowledge Planet | Subjects & Goals | Garden Profile Overview | Weekly Focus Stats |
| :---: | :---: | :---: | :---: |
| ![Planet](docs/screenshots/03-planet.png) | ![Subjects](docs/screenshots/04-subjects.png) | ![Overview](docs/screenshots/05-stats-overview.png) | ![Charts](docs/screenshots/05b-stats-charts.png) |

## Video Demo

- **1–3 minute walkthrough video**: Planned for the final submission phase after physical iPhone Expo Go sensor verification.
