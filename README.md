# FlipFocus

CS385FZ Mobile Application Development — Final Project (2026–2027 S1).

## Project Description

**FlipFocus** is a minimalist personal study timer and focus companion mobile application designed for university students. It pairs a physical "flip phone face-down to focus" ritual with botanical visual feedback: each completed focus session plants a subject-specific species on the user's personal 2.5D knowledge planet, while interrupted sessions leave a small withered twig. Tapping any plant on the planet reopens the study reflection note recorded for that session.

The visual identity uses a calm **white and botanical green** palette with card-based layouts and a floating capsule navigation bar.

### Implemented Prototype Modules (5 Core Screens)

1. **Authentication (`AuthScreen`)**: Email/password registration and login with client- and server-side validation, structured error feedback, secure token persistence, and a one-tap demo account fill (`demo@flipfocus.app` / `FlipFocus123!`).
2. **Flip-to-Focus Timer (`FocusScreen`)**: Subject & duration selector (`15m`, `25m`, `45m`, and `10s Demo`), dynamic 2.5D botanical canvas, `expo-sensors` accelerometer face-down detection, 5-second pickup grace-period warning with haptic feedback, keep-awake control, web/simulator demo controls, and a post-session reflection modal (`POST /api/sessions`).
3. **2.5D Knowledge Planet (`PlanetScreen`)**: Interactive SVG planet displaying planet growth level, progress toward the next stage, plants mapped from real focus sessions (`monstera`, `fern`, `sprout`, `cactus`, `bonsai`, `bamboo`, plus withered twigs for interrupted runs), and an expandable focus memory card on tap.
4. **Subjects & Weekly Goals (`SubjectsScreen`)**: Dedicated non-auth CRUD form (`POST/PUT/DELETE /api/subjects`) for creating, editing, and deleting study subjects with green theme swatches, weekly target minutes, assigned plant species, and weekly progress bars.
5. **Stats & Focus Logs (`StatsScreen`)**: User profile header with configurable API base URL and logout, 3x2 summary metrics grid, 7-day focused minutes bar chart, per-subject breakdown bars, and a focus history list supporting inline reflection edits (`PATCH /api/sessions/:id`) and deletion (`DELETE /api/sessions/:id`).

## Tech Stack

- **Frontend (`mobile/`)**: React Native `0.88.1` + Expo SDK `58` (`~58.0.26`) + TypeScript, `react-native-svg`, `@expo/vector-icons`, `expo-sensors`, `expo-haptics`, `expo-keep-awake`, `expo-secure-store`, `react-native-safe-area-context`
- **Backend (`server/`)**: Node.js `24` (ESM) + Express `5` + built-in `node:sqlite` (`DatabaseSync`) SQLite persistence, `node:crypto` `scrypt` password hashing, `jsonwebtoken` Bearer JWT auth, and `node:test` integration test suite (11 passing tests)
- **Database Schema**: Relational SQLite schema (`server/data/flipfocus.db`) with foreign keys across `users`, `subjects`, and `focus_sessions`

## Repository Structure

```text
FlipFocus/
├── docs/
│   ├── API_CONTRACT.md         # Shared REST API specification
│   ├── DESIGN_SYSTEM.md        # White-and-green visual tokens & layout guide
│   └── screenshots/            # Prototype web preview captures
├── mobile/                     # Expo SDK 58 + React Native + TypeScript client
│   ├── App.tsx
│   └── src/
│       ├── api/                # REST client with JWT header & error handling
│       ├── components/         # UI primitives, FocusCanvas, PlantGlyph SVGs
│       ├── context/            # AuthContext & DataContext
│       ├── screens/            # Auth, Focus, Planet, Subjects, Stats screens
│       └── utils/              # Storage fallback & formatting helpers
└── server/                     # Express 5 + SQLite REST API
    ├── src/
    │   ├── middleware/         # JWT auth guard & unified error handler
    │   ├── routes/             # auth, subjects, sessions, stats endpoints
    │   └── utils/              # validation, scrypt password, UTC date helpers
    └── tests/                  # Automated integration tests (node:test)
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

Run backend integration tests:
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

To point the mobile app at a remote/tunneled backend API, set `EXPO_PUBLIC_API_URL=https://<your-api>/api` or update the API address directly inside **Stats & Logs -> API address**.

Run frontend typecheck and web export verification:
```bash
cd mobile
npm run typecheck
npm run export:web
```

## Prototype Screenshots (Web Preview)

| Login / Register | Flip-to-Focus | 2.5D Knowledge Planet | Subjects Form | Stats & Logs |
| :---: | :---: | :---: | :---: | :---: |
| ![Auth](docs/screenshots/01-auth.png) | ![Focus](docs/screenshots/02-focus.png) | ![Planet](docs/screenshots/03-planet.png) | ![Subjects](docs/screenshots/04-subjects.png) | ![Stats](docs/screenshots/05-stats.png) |

## Video Demo

- **1–3 minute walkthrough video**: Planned for the final submission phase after physical iPhone Expo Go sensor verification and UI polish.
