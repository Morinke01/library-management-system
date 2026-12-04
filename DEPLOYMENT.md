# Deployment

The API and client are deployed separately from the `main` branch. The database is PostgreSQL on Supabase.

## API (`api/`) on Render

| Setting | Value |
|---|---|
| Root Directory | `api` |
| Build Command | `npm install && npx prisma generate && npm run build` |
| Start Command | `npx prisma migrate deploy && node dist/main.js` |

| Environment variable | Purpose |
|---|---|
| `DATABASE_URL` | Database connection |
| `DIRECT_URL` | Connection used by Prisma commands |
| `JWT_SECRET` | Signs login tokens |
| `NODE_VERSION` | `24` |
| `FRONTEND_URL` | Allowed browser origin, with no trailing slash |

`prisma migrate deploy` applies existing migrations without resetting data. `prisma migrate dev` is not used in production.

## Client (`client/`) on Vercel

| Setting | Value |
|---|---|
| Root Directory | `client` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| `VITE_API_URL` | `https://library-management-system-xmb4.onrender.com` |

## Issues found and resolved

| Issue | Resolution |
|---|---|
| A patron promoted from the waitlist could not be marked as borrowing, because the held copy was subtracted twice | Promoted requests are now marked as reserved (found in code review) |
| Two simultaneous requests could create duplicate waitlist entries | Added a unique index for waiting entries |
| A patron could send several borrow requests for the same book | The API now rejects a second active request, and the app shows why |
| Tests failed on Node 22 | Use Node 24.9 or newer |
| E2E tests tried to connect to the configured database | The database service is mocked in tests |
| Page refreshes on client routes would not match a file on Vercel | Added a rewrite in `client/vercel.json` |
| The API accepted browser requests from any origin | Restricted with `FRONTEND_URL` |

## Checks on the live site

Passed on 4 December 2026: books load, patron and librarian logins, refresh on `/my-requests`, space booking including rejection of an overlap, and the librarian desk.
