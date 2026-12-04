# CareConnect

Charity Donation and Volunteer Management System. React (Vite) and Tailwind CSS on the front, Express and MySQL on the back. The folder layout follows the NovaMart project.

## What it does

| Objective | Where to find it |
|---|---|
| 1. Donors browse current needs and submit pledges | `/needs`, `/needs/:id`, `/pledge` |
| 2. Admins manage drives, inventory and volunteer schedules | `/admin/needs`, `/admin/inventory`, `/admin/shifts` |
| 3. Volunteer application with availability review and code of conduct | `/volunteer/apply`, `/admin/volunteers` |
| 4. Admin dashboard with key metrics and CSV exports | `/admin` |
| 5. Lifecycle tracking for pledges and shifts | `/my/pledges/:id`, `/admin/pledges`, shift rosters |

### Lifecycles

- **Pledge:** Pending, Approved, Received, Distributed. A pending pledge can also be Declined, and a pending or approved one can be Cancelled. Marking a pledge Received records the quantity that actually arrived and adds it to inventory. Marking it Distributed takes it out of inventory. Every change is saved in a history that the donor can see.
- **Shift:** Scheduled, then Completed or Cancelled. Each volunteer signup moves from Signed Up to Attended or No Show. Completing a shift records anyone not marked present as a no-show, so every signup is accounted for.
- **Volunteer application:** Pending, then Approved or Rejected. Applicants must tick the code of conduct (the version they agreed to and the time are stored). Only approved volunteers can sign up for shifts.

## Setup

You need Node.js 20 or newer and MySQL 8 (or MariaDB 10.5+) — or omit the database variables to use the built-in in-memory demo store.

### 1. Install and build from root

```bash
npm install
cp .env.example .env      # optionally add DATABASE_URL and JWT_SECRET
npm run dev               # builds frontend and starts Express + API on http://localhost:3000
```

If using a MySQL database (`DATABASE_URL` or `DB_HOST`), tables and demo accounts are created automatically on first query, or you can run `npm --prefix backend run db:setup` manually.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `careconnect.adminuser@gmail.com` | `newPasswordAdmin123!` |
| Donor | `donor@careconnect.test` | `Password123!` |
| Approved volunteer | `volunteer@careconnect.test` | `Password123!` |
| Applicant (pending review) | `applicant@careconnect.test` | `Password123!` |

Change or delete these before any real use. New sign-ups are always regular members. To make someone an administrator, promote them from `/admin/users` or run `UPDATE users SET role = 'admin' WHERE email = '...';`.

## Passwords and security

- **Rate limits.** 10 failed log ins per 15 minutes, 10 new accounts per hour, and 5 account deletion attempts per 15 minutes per visitor. Successful log ins are not counted. Visitors who go over get a clear message and a 429 response.
- **Security headers** are added to every response with `helmet`.
- When the backend runs behind a proxy or hosting platform (such as Vercel), set `TRUST_PROXY=1` in `.env` so rate limiting tracks individual visitors accurately.
- **Password storage.** Passwords are hashed with `bcryptjs` and sessions use a 7-day JWT stored in the browser.

## Project structure

```
careconnect/
  api/index.js                Vercel serverless API entry point
  vercel.json                 Vercel build and rewrite config
  backend/
    config/db.js              MySQL pool (and in-memory fallback)
    middleware/auth.js        JWT login check, admin check
    middleware/rateLimit.js   limits on log in, sign up, and account deletion
    routes/                   auth, categories, drives, needs, pledges,
                              inventory, volunteers, shifts, admin
    utils/                    transactions, CSV, inventory movements, dates, errors
    database/schema.sql       tables
    database/bootstrap.js     auto schema & demo seed
    database/setup.js         manual CLI database setup
    server.js
  frontend/
    src/
      components/             Navbar, Footer, Modal, StatusBadge, ProgressBar, AdminLayout ...
      context/                AuthContext (login), PledgeContext (pledge basket)
      pages/                  landing, donor, and volunteer pages
      pages/admin/            dashboard, pledges, needs and drives, inventory,
                              volunteers, shifts, users
      services/api.js         axios client
```

## Design notes

- A donor can never pledge more than is still needed. The check runs inside a database transaction with a row lock, so two donors cannot claim the same remaining quantity.
- Only needs that are visible and belong to no drive, or to an Active drive, are shown to donors.
- Admin routes are protected on the server, not just hidden in the interface.
- CSV exports neutralize cells that begin with `=`, `+`, `-` or `@`, so spreadsheet apps will not run them as formulas.