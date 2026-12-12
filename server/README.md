# FlipFocus API

Use Node.js 24 and run the following commands from `server/`.

```sh
npm install
npm start
npm test
```

The API listens on port 4000 by default. Set `PORT`, `DB_PATH` or `JWT_SECRET` in the environment or in a local `.env` file based on `.env.example`. SQLite defaults to `server/data/flipfocus.db`. Relative database paths resolve from the process working directory. For disposable runs, set `DB_PATH=:memory:`.

Production requires a private `JWT_SECRET`. The built-in secret is for local development only. Tokens use HS256 and expire after seven days. JSON bodies are limited to 100 KiB. Registration accepts passwords of 6–1024 Unicode code points. Login also caps passwords at 1024. Both paths use asynchronous scrypt.

Startup seeds the demo account unless `NODE_ENV=test`. Run `npm run seed` to seed explicitly. Repeated runs preserve the demo account and its existing data.

File databases use WAL with foreign keys enabled and a five-second busy timeout. SIGINT and SIGTERM stop new requests, allow up to ten seconds for active connections to finish, then close SQLite.

Deleting a subject removes its sessions via SQLite `ON DELETE CASCADE`. Requests for missing or foreign-owned resources return 404. Session lists are newest first, ordered by `startedAt` and then descending ID.

Statistics use UTC and group records by `startedAt`. Weekly progress starts on Monday. Session counts include both statuses. Focused minutes, streaks and plants count completed sessions. Focus time is summed in seconds before rounding down to minutes. Current streaks can end today or yesterday. The seven-day series includes today and fills missing days with zero.

Session timestamps require a timezone and are stored in UTC with millisecond precision. The summary lists every subject in ascending ID order, including subjects with zero completed minutes.

Planet stages unlock at 0, 120, 300, 600 and 1200 completed minutes. `nextLevelMinutes` is the total needed for the next stage. At the final stage it holds the cap of 1200 minutes.
