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

You need Node.js 20 or newer and MySQL 8 (or MariaDB 10.5+).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # then edit DB_PASSWORD and JWT_SECRET
npm run db:setup          # creates the database, tables and demo data
npm run dev               # API on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # site on http://localhost:5173
```

If your API runs somewhere else, copy `frontend/.env.example` to `frontend/.env` and change `VITE_API_URL`.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@careconnect.test | Admin123! |
| Donor | donor@careconnect.test | Password123! |
| Approved volunteer | volunteer@careconnect.test | Password123! |
| Applicant (pending review) | applicant@careconnect.test | Password123! |

Change or delete these before any real use. New sign-ups are always regular members. To make someone an administrator, run `UPDATE users SET role = 'admin' WHERE email = '...';`.

## Email notifications

CareConnect emails people when something happens to their request. Messages use the same red, icy blue and off-white colors as the site.

| Who | When they get an email |
| --- | --- |
| Donor | Pledge submitted, approved, declined, received, distributed, or cancelled by the team |
| Applicant | Application received, approved, or not approved (with the team's note) |
| Volunteer | Signed up for a shift, signup cancelled, shift cancelled or changed by the team, and a reminder the day before the shift |
| Admin (optional) | A new pledge or volunteer application arrives, if `ADMIN_NOTIFY_EMAIL` is set |

Set it up in `backend/.env` with any SMTP account (Gmail with an App Password, Brevo, SendGrid, Mailtrap and so on):

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=you@gmail.com
SMTP_PASS=your_app_password
MAIL_FROM=CareConnect <you@gmail.com>
ADMIN_NOTIFY_EMAIL=admin@yourcharity.org
```

With `SMTP_HOST` empty, nothing is sent and each email is printed in the backend terminal instead, which is handy while developing. A failed email never blocks the action that caused it. Every attempt is recorded in the `email_log` table with the status Sent, Failed or Logged. Existing databases get the new table and column automatically the next time the server starts. Shift reminders run hourly while the server is running.

## Passwords and security

- **Forgot password.** The log in page links to a reset page. The user enters their email and gets a link that works once and expires after 60 minutes. Asking again cancels the older link, and the page gives the same answer whether or not the email has an account. After the change the user gets a confirmation email. Only a hash of the link code is stored, in the `password_resets` table, which is created automatically the next time the server starts. Reset emails need SMTP to be set up (see above). Without it the link is printed in the backend terminal.
- **Admins** can use the same Forgot password page to change their password, so no SQL is needed.
- **Rate limits.** 10 failed log ins per 15 minutes, 10 new accounts per hour, 5 reset requests per 15 minutes per visitor, and 3 reset requests per hour for any one email. Successful log ins are not counted. Visitors who go over get a clear message and a 429 response.
- **Security headers** are added to every response with `helmet`.
- When the backend runs behind a proxy or hosting platform, set `TRUST_PROXY=1` in `.env`, otherwise every visitor looks like the same address and shares one limit.
- Logins already issued stay valid until they expire (7 days), even after a password reset.

## Project structure

```
careconnect/
  backend/
    config/db.js              MySQL connection pool
    middleware/auth.js        JWT login check, admin check
    middleware/rateLimit.js   limits on log in, sign up and password reset
    routes/                   auth, categories, drives, needs, pledges,
                              inventory, volunteers, shifts, admin
    utils/                    transactions, CSV, inventory movements, email (mailer, templates, reminders)
    database/schema.sql       tables
    database/setup.js         creates the database and demo data
    server.js
  frontend/
    src/
      components/             Navbar, Modal, StatusBadge, ProgressBar, AdminLayout ...
      context/                AuthContext (login), PledgeContext (pledge basket)
      pages/                  donor and volunteer pages
      pages/admin/            dashboard, pledges, needs and drives, inventory,
                              volunteers, shifts
      services/api.js         axios client
```

## Design notes

- A donor can never pledge more than is still needed. The check runs inside a database transaction with a row lock, so two donors cannot claim the same remaining quantity.
- Only needs that are visible and belong to no drive, or to an Active drive, are shown to donors.
- Admin routes are protected on the server, not just hidden in the interface.
- Passwords are hashed with bcrypt. Logins use a 7 day JWT stored in the browser.
- CSV exports neutralize cells that begin with `=`, `+`, `-` or `@`, so spreadsheet apps will not run them as formulas.

## Not included yet

Online payments, SMS notifications, and email address verification at sign up. They are good next steps before a public launch.