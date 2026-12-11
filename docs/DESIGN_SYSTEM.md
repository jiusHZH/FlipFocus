# FlipFocus Design System & Layout Guide (Prototype v1)

## Visual Direction
- **Palette**: Fresh, calm **White + Botanical Green** palette inspired by indoor plants and morning sunlight. **Do NOT use blue** for backgrounds, buttons, tabs, borders, or charts.
- **Layout Inspiration**: Clean card-based layouts, rounded floating bottom tab capsule, 3x2 metric grids, clean segmented filters, and illustrated top canvas cards (referencing the spatial division in `style_references/`).

## Color Tokens
- `bgCanvas`: `#F6FAF6` (soft botanical off-white page background)
- `bgSurface`: `#FFFFFF` (elevated card surface)
- `bgSurfaceMuted`: `#EDF6EE` (subtle green-tinted chips, inputs, chart tracks)
- `bgMintAccent`: `#DCF0E2` (soft highlight badges, active soft pill)
- `borderSubtle`: `#D7E8DC` (1px hairline borders on cards & metric tiles)
- `primary`: `#2F855A` (forest leaf green — primary buttons, active bottom tab, bar chart fill)
- `primaryDark`: `#226344` (pressed state, strong emphasis)
- `primaryLight`: `#57A773` (secondary positive accents, sprouting elements)
- `textPrimary`: `#1A3326` (deep botanical charcoal-green)
- `textSecondary`: `#527060` (muted sage text)
- `textMuted`: `#839E8F` (captions, placeholders)
- `warning`: `#D9822B` (grace-period pickup alert / withered branch accent)
- `danger`: `#C54B4B` (destructive delete / error messages)

## Subject Plant Swatches (Green-Harmonious)
- `#2F855A` (Forest Green — Monstera)
- `#4A9D68` (Meadow Green — Fern)
- `#6BB371` (Sprout Green — Sprout)
- `#3D7A5E` (Jade Pine — Bonsai)
- `#7FA650` (Olive Leaf — Cactus)
- `#2A6F56` (Bamboo Green — Bamboo)

## Screen Structure (5 Core Views)
1. **Auth Screen** (when unauthenticated): Clean botanical card on `#F6FAF6` with Login / Register toggle, input validation, error banner, and a subtle "Use Demo Account" shortcut (`demo@flipfocus.app` / `FlipFocus123!`).
2. **Focus Screen (Tab 1)**:
   - Top illustrated botanical meadow/sprout canvas card (SVG) showing current state (`Ready`, `Flip Down to Start`, `Focusing`, `Grace Period Warning`, `Completed`).
   - Bottom white rounded control card: "What do you like to focus on now?", horizontal subject selector chips, duration presets (`15m`, `25m`, `45m`, plus `10s Demo`), large centered circular green primary button (`Start` / `Flip`), and compact Demo Simulator toggle ("Simulate Face-Down" / "Simulate Pick-Up") alongside real `Accelerometer` flip detection.
   - Post-session modal for writing a quick 1-sentence reflection note and saving to `POST /api/sessions`.
3. **Planet Screen (Tab 2)**:
   - Header showing Planet Stage badge (e.g., "Lv.2 Sprouting Meadow") and progress bar to next stage.
   - Interactive 2.5D Botanical Planet canvas (SVG): circular green-cream planet with subtle orbital rings and rendered SVG plants positioned along its surface from `GET /api/sessions` (completed sessions = lush species plants; interrupted sessions = small withered twigs).
   - Tapping any plant opens a detail card showing subject, duration, timestamp, and reflection note.
4. **Subjects Screen (Tab 3)**:
   - Dedicated non-auth form ("Add / Edit Subject") sending data to `POST/PUT/DELETE /api/subjects`: subject name, weekly goal minutes, plant species picker, and green swatch picker.
   - List of subject cards with weekly progress bars (`weeklyCompletedMinutes / weeklyGoalMinutes`).
5. **Stats & Logs Screen (Tab 4)**:
   - Compact Profile header card (user name, email, Logout button).
   - 3x2 rounded white/green-bordered metric grid (Total Sessions, Focused Time, Completion Rate, Longest Streak, Plants Grown, Current Streak).
   - 7-day bar chart card (`dailyMinutes`) and per-subject breakdown bars.
   - Scrollable Focus History list with inline note editing (`PATCH /api/sessions/:id`) and delete (`DELETE /api/sessions/:id`).

## Bottom Navigation
- Floating rounded pill bar (`#2F855A` background with soft active white/mint indicator, or crisp white capsule with `#2F855A` active pill — white capsule with `#2F855A` active pill or soft `#2F855A` bar matching the reference layout). Tabs: `Focus`, `Planet`, `Subjects`, `Stats`.
