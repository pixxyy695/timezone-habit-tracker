# Daymark : Timezone-Correct Habit Tracker

Daymark is a full-stack habit tracker built around one rule: a streak belongs to the user's local calendar, not to elapsed hours or the server's UTC date. Users can register, create habits, check in once per local day, backfill missed dates, inspect paginated history, and change their timezone without rewriting history.

## Tech stack

- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS
- Backend: Node.js, Express, TypeScript, Zod, Helmet, CORS
- Data: MongoDB and Mongoose
- Authentication: JWT and bcryptjs
- Time: Luxon
- Tests: Vitest
- CI: GitHub Actions on Node.js 22

## Architecture

```text
Next.js browser application
          ↓ REST + JWT
Express API (all business rules)
          ↓ Mongoose
       MongoDB
```

The frontend renders server-provided streak values. It never decides whether a streak is active.

## Local-day model

```text
User IANA timezone
        ↓
local calendar day (YYYY-MM-DD)
        ↓
CheckIn.localDate
        ↓
pure streak engine
```

UTC timestamps are stored for auditing, but UTC timestamps are never used to determine streak adjacency. Each check-in stores:

- `checkedInAt`: the real UTC instant for a same-day check-in, or a stable UTC instant derived from local noon for a backfill.
- `localDate`: the immutable `YYYY-MM-DD` business date used by the streak engine.
- `timezone`: the IANA timezone that assigned that local date.

Timezone-sensitive helpers are isolated in `backend/src/utils/localDay.ts`. `backend/src/utils/streak.ts` is a pure function that receives only stored local dates and the current local date. It never reads MongoDB, Express, JWTs, or UTC timestamps.

### Why backfills use local noon

A past date does not have a naturally occurring check-in instant. Daymark maps it to 12:00 in the user's current timezone and stores that value in UTC. Noon avoids unusual local-midnight transitions. `localDate`, not this synthetic audit instant, remains authoritative.

## One-per-local-day enforcement

MongoDB enforces the invariant under concurrent requests:

```ts
checkInSchema.index({ habitId: 1, localDate: 1 }, { unique: true });
```

The index intentionally excludes `timezone`. A timezone change cannot create a second record for the same habit and `localDate`. MongoDB error `11000` is returned as HTTP `409` with code `DUPLICATE_CHECKIN`; the API does not depend on a race-prone pre-insert lookup.

## Streak definitions

- Longest streak: the largest run of consecutive stored local dates.
- Current streak: consecutive days ending today, or ending yesterday if today has not yet been completed.
- If neither today nor yesterday is present, current streak is zero.

Dates are deduplicated, sorted lexicographically in normalized ISO form, and compared by Luxon calendar-day subtraction. No `milliseconds / 86400000` calculation exists.

### Backfilling

Streak counters are not stored on `Habit`. Every read recalculates them from check-ins, so adding a missing date immediately joins adjacent runs without repair jobs or stale counters.

### Habit creation boundary

Before accepting a backfill, the API converts the habit's UTC creation instant into the user's current timezone and compares the resulting local calendar date. A check-in earlier than that local date is rejected with `CHECKIN_BEFORE_HABIT_CREATION`.

### Timezone changes and history

Historical local dates and their recorded timezone are immutable. Updating the user's timezone only affects the definition of today, validation, and future check-ins. Existing `localDate` and `timezone` fields are never reinterpreted from `checkedInAt` and never updated.

### Daylight saving time

Calendar-date arithmetic is used instead of elapsed milliseconds, so 23-hour and 25-hour local days do not break streak calculation. Tests cover New York spring-forward and fall-back transitions as well as UTC-to-local conversion near both boundaries.

## Data models

### User

`email`, hidden `passwordHash`, validated IANA `timezone`, timestamps. Email is normalized and unique.

### Habit

`userId`, `name`, optional `description`, timestamps. All reads and mutations verify ownership on the server.

### CheckIn

`habitId`, `userId`, UTC `checkedInAt`, immutable `localDate`, recorded `timezone`, timestamps. A unique compound index protects `habitId + localDate`.

## API

All responses use JSON. Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account with email, password, and timezone |
| POST | `/api/auth/login` | Authenticate and return a JWT |
| GET | `/api/auth/me` | Return the authenticated user |
| GET | `/api/habits` | List owned habits with server-calculated streaks |
| POST | `/api/habits` | Create a habit |
| GET | `/api/habits/:id` | Get one owned habit with streak state |
| PATCH | `/api/habits/:id` | Edit an owned habit |
| DELETE | `/api/habits/:id` | Delete an owned habit and its check-ins |
| POST | `/api/habits/:id/check-ins` | Check in today or backfill `{ "date": "YYYY-MM-DD" }` |
| GET | `/api/habits/:id/check-ins?page=1&limit=20` | Read newest-first paginated history |
| PATCH | `/api/users/timezone` | Update the current timezone without rewriting history |
| GET | `/api/health` | Health response |

History defaults to page 1 and 20 records, with a maximum `limit` of 100. The response includes total rows, total pages, and Previous/Next flags used directly by the UI.

Errors consistently follow:

```json
{
  "error": {
    "code": "FUTURE_CHECKIN",
    "message": "Check-ins cannot be created for future local dates."
  }
}
```

## Local setup

Prerequisites: Node.js 20.11 or newer and a reachable MongoDB instance.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure the API:

   ```bash
   cp backend/.env.example backend/.env
   ```

3. Configure the frontend:

   ```bash
   cp frontend/.env.example frontend/.env.local
   ```

4. Start both processes in separate terminals:

   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

5. Open `http://localhost:3000`.

### Environment variables

Backend:

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/habit-tracker
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
```

Frontend:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Production must use a long random JWT secret and restrict `CLIENT_URL` to the deployed frontend origin.

## Validation and security

- bcrypt cost factor 12 and no plaintext password storage
- JWT secrets sourced from environment variables
- protected Express routes and explicit ownership checks
- server-side Zod validation for every body and query string
- strict IANA-zone validation; abbreviations such as `IST` and `EST` are rejected
- Helmet, bounded JSON bodies, CORS, and rate-limited authentication endpoints
- hidden `passwordHash`, no stack traces, and consistent API error codes

## Tests

Run:

```bash
cd backend
npm test
```

The suite covers empty/single/consecutive/gapped/current/dead streaks, backfill merging, the assignment's exact 20-hour and 11-hour example, duplicate local dates, malformed/future/pre-creation dates, IANA validation, Kolkata UTC boundaries, same-day instants around UTC midnight, DST spring-forward/fall-back, immutable historical timezone semantics, the new timezone for future records, ownership/not-found rules, the database unique index, duplicate-key mapping, and pagination defaults/bounds/first/last/empty metadata.

## CI

`.github/workflows/ci.yml` runs separate frontend and backend jobs on every push and pull request. Each job installs from its lockfile and runs lint plus production build; the backend also runs all tests. Compilation uses development defaults and does not require production secrets.

## Tradeoffs and design decisions

- JWTs are stored in browser local storage for a focused take-home implementation. A production system with same-origin hosting could prefer short-lived access tokens in secure HTTP-only cookies plus CSRF protection.
- Habit deletion removes dependent check-ins immediately after the owned habit is deleted. A replica-set deployment could wrap this in a MongoDB transaction; the current order prevents access to orphaned records even if cleanup is interrupted.
- Streaks are calculated on reads for correctness under backfill. At much larger scale, dates could be incrementally materialized or cached while retaining `localDate` as source of truth.
- History uses simple offset pagination because it is reviewable and fits the assignment. Cursor pagination would be preferable for very large histories with frequent writes.
- The timezone selector accepts any validated IANA identifier, with common suggestions rather than shipping a large static timezone dataset.

## Project structure

```text
habit-tracker/
├── frontend/
│   ├── app/
│   ├── components/
│   ├── context/
│   ├── lib/
│   └── types/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   └── tests/
├── .github/workflows/ci.yml
├── package.json
├── README.md
└── .gitignore
```
