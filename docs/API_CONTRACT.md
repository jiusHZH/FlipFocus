# FlipFocus REST API Contract (v1 Prototype)

Base URL: `http://<host>:4000/api` (default local port `4000`, configurable via `PORT`).
All JSON request/response bodies use `Content-Type: application/json`.
Authenticated endpoints require header: `Authorization: Bearer <jwt_token>`.

## Standard Error Format

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error message",
    "details": {}
  }
}
```

Common HTTP status codes: `200`, `201`, `204`, `400` (validation), `401` (unauthorized), `403` (forbidden), `404` (not found), `409` (conflict, e.g. duplicate email), `500`.

---

## 1. Health

### `GET /api/health`
Response `200`:
```json
{ "status": "ok", "service": "flipfocus-api", "timestamp": "2026-12-11T09:00:00.000Z" }
```

---

## 2. Authentication

### `POST /api/auth/register`
Body:
```json
{ "name": "Alex Chen", "email": "alex@example.com", "password": "Password123" }
```
Validation: `name` (1..60 chars), valid `email`, `password` (>= 6 chars).
Side effect: Creates 3 starter subjects (`Algorithms`, `Mobile Dev`, `English Reading`) for the new user.
Response `201`:
```json
{
  "token": "<jwt>",
  "user": { "id": 1, "name": "Alex Chen", "email": "alex@example.com", "createdAt": "..." }
}
```

### `POST /api/auth/login`
Body:
```json
{ "email": "alex@example.com", "password": "Password123" }
```
Response `200`:
```json
{
  "token": "<jwt>",
  "user": { "id": 1, "name": "Alex Chen", "email": "alex@example.com", "createdAt": "..." }
}
```

### `GET /api/auth/me` (Auth required)
Response `200`:
```json
{
  "user": { "id": 1, "name": "Alex Chen", "email": "alex@example.com", "createdAt": "..." }
}
```

---

## 3. Subjects (Auth required, scoped to current user)

Valid `plantSpecies` enum: `"fern" | "monstera" | "sprout" | "cactus" | "bonsai" | "bamboo"`.

### `GET /api/subjects`
Response `200`:
```json
{
  "subjects": [
    {
      "id": 1,
      "name": "Mobile Dev",
      "color": "#2F855A",
      "weeklyGoalMinutes": 180,
      "plantSpecies": "monstera",
      "weeklyCompletedMinutes": 45,
      "totalSessions": 3,
      "createdAt": "...",
      "updatedAt": "..."
    }
  ]
}
```

### `POST /api/subjects`
Body:
```json
{
  "name": "Algorithms",
  "color": "#3B9C6F",
  "weeklyGoalMinutes": 120,
  "plantSpecies": "fern"
}
```
Validation: `name` (1..50 chars), `color` (hex `#RRGGBB`), `weeklyGoalMinutes` (integer 10..2400), `plantSpecies` in allowed enum.
Response `201`: `{ "subject": { ... } }`

### `PUT /api/subjects/:id`
Body: same fields as `POST /api/subjects` (all optional, validated if provided).
Ownership check required (`404` if not found or belongs to another user).
Response `200`: `{ "subject": { ... } }`

### `DELETE /api/subjects/:id`
Ownership check required. Deletes subject (and nullifies or cascades sessions cleanly; prefer `ON DELETE CASCADE` or retain snapshot — use `ON DELETE CASCADE` in SQLite schema and document clearly).
Response `200`: `{ "deleted": true, "id": 1 }`

---

## 4. Focus Sessions (Auth required, scoped to current user)

### `GET /api/sessions`
Optional query params: `subjectId`, `status` (`completed` | `interrupted`), `limit` (default 50, max 200).
Response `200`:
```json
{
  "sessions": [
    {
      "id": 10,
      "subjectId": 1,
      "subjectName": "Mobile Dev",
      "subjectColor": "#2F855A",
      "plantSpecies": "monstera",
      "plannedMinutes": 25,
      "actualSeconds": 1500,
      "status": "completed",
      "note": "Finished API integration prototype",
      "startedAt": "2026-12-11T08:00:00.000Z",
      "endedAt": "2026-12-11T08:25:00.000Z",
      "createdAt": "2026-12-11T08:25:01.000Z"
    }
  ]
}
```

### `POST /api/sessions`
Body:
```json
{
  "subjectId": 1,
  "plannedMinutes": 25,
  "actualSeconds": 1500,
  "status": "completed",
  "note": "Completed first sprint",
  "startedAt": "2026-12-11T08:00:00.000Z",
  "endedAt": "2026-12-11T08:25:00.000Z"
}
```
Validation: `subjectId` must exist and belong to current user; `plannedMinutes` integer 1..240; `actualSeconds` integer 1..86400; `status` in `"completed" | "interrupted"`; `note` string max 500 chars (default `""`).
Response `201`: `{ "session": { ... } }`

### `PATCH /api/sessions/:id`
Body: `{ "note": "Updated reflection note" }`
Ownership check required.
Response `200`: `{ "session": { ... } }`

### `DELETE /api/sessions/:id`
Ownership check required.
Response `200`: `{ "deleted": true, "id": 10 }`

---

## 5. Statistics & Planet Summary (Auth required)

### `GET /api/stats/summary`
Response `200`:
```json
{
  "summary": {
    "totalSessions": 12,
    "completedSessions": 10,
    "interruptedSessions": 2,
    "completionRate": 83,
    "totalFocusedMinutes": 265,
    "longestStreakDays": 4,
    "currentStreakDays": 2,
    "plantsGrown": 10,
    "planetStage": {
      "level": 2,
      "name": "Sprouting Meadow",
      "nextLevelMinutes": 300
    },
    "dailyMinutes": [
      { "date": "2026-12-05", "label": "Sat", "minutes": 30 },
      { "date": "2026-12-06", "label": "Sun", "minutes": 45 },
      { "date": "2026-12-07", "label": "Mon", "minutes": 25 },
      { "date": "2026-12-08", "label": "Tue", "minutes": 60 },
      { "date": "2026-12-09", "label": "Wed", "minutes": 40 },
      { "date": "2026-12-10", "label": "Thu", "minutes": 20 },
      { "date": "2026-12-11", "label": "Fri", "minutes": 45 }
    ],
    "subjectBreakdown": [
      {
        "subjectId": 1,
        "name": "Mobile Dev",
        "color": "#2F855A",
        "plantSpecies": "monstera",
        "minutes": 140,
        "sessions": 6
      }
    ]
  }
}
```

## Demo Seed Account
When server starts (or via `npm run seed`), ensure demo account exists (idempotent):
- Email: `demo@flipfocus.app`
- Password: `FlipFocus123!`
- Seeded with 4 subjects and 6 sample focus sessions (5 completed, 1 interrupted) over the past 5 days so all charts, planet plants, and logs look rich immediately.
