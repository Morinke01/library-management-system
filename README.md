# Open Shelf: Library Management System

A community library web app where patrons find and borrow books, join waitlists and book study spaces, and librarians manage requests and bookings.

- **Live app:** https://library-management-system-roan-five.vercel.app/
- **Live API:** https://library-management-system-xmb4.onrender.com (try [`/books`](https://library-management-system-xmb4.onrender.com/books))

The API is on a hosting plan that may take a while to respond to the first request after being idle.

## Sustainable Development Goal

Open Shelf supports **SDG 4: Quality Education**. It makes books and study spaces easier to find and share: patrons can see what is available, queue fairly for books that are out, and reserve a place to study.

## Features

**Patrons**
- Browse, search, filter by genre and sort the catalog
- Register and log in
- Keep a reading list and send it as borrow requests
- Track request status, due dates and fines
- Book a study space, with double-booking prevented

**Librarians**
- Approve or reject borrow requests and set due dates
- Mark books borrowed, overdue and returned
- View and cancel space bookings
- Manage books and genres through the API

**Advanced feature: book waitlist**
- Join the queue when every copy of a book is out, and leave at any time
- A returned copy is held for the longest-waiting patron, who gets a borrow request automatically
- Cancelling a held request passes the copy to the next person
- Duplicate waiting entries and duplicate active requests are blocked

**Rules**
- Overdue fine: 10 units per day late (a part day counts as a full day), calculated by the API
- Librarian actions are protected by JWT authentication and role checks

**Known limitation:** when a librarian adds copies of a book, patrons already waiting are not promoted automatically.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, React Router, Axios, Vite |
| Backend | NestJS, Passport JWT, class-validator |
| Database | PostgreSQL (Supabase), Prisma |
| Testing | Jest, Supertest |
| Hosting | Vercel (client), Render (API) |

## Screenshots

### Catalog
![Catalog](docs/screenshots/catalog.png)

### Book page with waitlist
![Waitlist](docs/screenshots/waitlist.png)

### My requests
![My requests](docs/screenshots/my-requests.png)

### Study space booking
![Space booking](docs/screenshots/booking.png)

### Librarian desk
![Librarian desk](docs/screenshots/librarian.png)

## Setup

You need Node.js 24.9 or newer and a PostgreSQL database.

### API

```bash
cd api
npm install
cp .env.example .env
```

In `api/.env`, set `DATABASE_URL`, `DIRECT_URL` and `JWT_SECRET`. To create a librarian account when seeding, also set `LIBRARIAN_EMAIL` and `LIBRARIAN_PASSWORD`. Never commit this file.

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed      # use on a new database; it resets seeded books' copy totals
npm run start:dev       # http://localhost:3000
```

### Client

```bash
cd client
npm install
cp .env.example .env    # VITE_API_URL=http://localhost:3000
npm run dev             # http://localhost:5173
```

## Testing

```bash
cd api
npm test            # unit tests: waitlist, booking conflicts, fines
npm run test:e2e    # HTTP tests: role checks, booking and waitlist routes
```

The tests mock the database.

## More

- [Deployment notes](DEPLOYMENT.md)
- [Contributions](CONTRIBUTIONS.md)
