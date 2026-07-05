# Multi-Tenant Feature Flag Management System

Built for the Byepo Technologies "Pragmatist" technical assessment.

## Tech stack

| Layer | Choice |
|---|---|
| Backend | Node.js + Express |
| Database | MongoDB (Mongoose) |
| Frontend | React + TypeScript + Tailwind CSS (3 separate Vite apps) |
| Auth | JWT (jsonwebtoken) + bcrypt password hashing |

## Project structure

```
byepo-feature-flags/
├── backend/                  Express API
│   ├── config/db.js          Mongo connection
│   ├── models/               Organization, User, FeatureFlag
│   ├── middleware/auth.js    JWT verification + role guard
│   ├── routes/
│   │   ├── superadmin.js     login, create/list organizations
│   │   ├── orgadmin.js       signup, login, feature flag CRUD
│   │   └── user.js           public org list + flag check (no auth)
│   └── server.js
└── frontend/
    ├── super-admin-app/      port 5173
    ├── admin-app/            port 5174
    └── user-app/             port 5175
```

## Running it locally

### 1. Backend

```bash
cd backend
npm install
```
Copy `.env.example` to `.env` and update the required environment variables.

- **Linux/macOS**
  ```bash
  cp .env.example .env
  ```

- **Windows Command Prompt**
  ```cmd
  copy .env.example .env
  ```
Then start the server:

```bash
npm run dev
```

Requires a MongoDB instance. Easiest options:
- Local: `mongod` running on `mongodb://127.0.0.1:27017`
- Free hosted: MongoDB Atlas — paste the connection string into `MONGO_URI`

The API runs on `http://localhost:5000` by default.

### 2. Frontends

Each is a separate Vite app — run them in three terminals:

```bash
cd frontend/super-admin-app # :5173

npm install
```
Copy `.env.example` to `.env` and update the required environment variables.

**Linux/macOS**

```bash
cp .env.example .env
```

**Windows Command Prompt**

```cmd
copy .env.example .env
```

Start the application:

```bash
npm run dev

```bash
cd frontend/admin-app #: 5174

npm install
```

Copy `.env.example` to `.env` and update the required environment variables.

**Linux/macOS**

```bash
cp .env.example .env
```

**Windows Command Prompt**

```cmd
copy .env.example .env
```

Start the application:

```bash
npm run dev
```

```bash
cd frontend/user-app #:5175

npm install
```
Copy `.env.example` to `.env` and update the required environment variables.

**Linux/macOS**

```bash
cp .env.example .env
```

**Windows Command Prompt**

```cmd
copy .env.example .env
```
Start the application:

```bash
npm run dev
```

### 3. Try the full flow

1. Open **Super Admin** (5173) → log in with the credentials from `backend/.env` (defaults: `superadmin@byepo.in` / `SuperSecret123!`) → create an organization, e.g. "Acme Corp".
2. Open **Org Admin** (5174) → sign up, selecting "Acme Corp" → log in → create a feature flag, e.g. `dark_mode`, enabled.
3. Open **User app** (5175) → select "Acme Corp" → enter `dark_mode` → see it's enabled.

### 4. Run the tests

```bash
cd backend
npm run test
```

Uses `mongodb-memory-server` — spins up a temporary in-memory MongoDB per test run, so it needs no external database and won't touch your real data. Covers: super admin auth, org admin signup/login validation, feature-key format rules, and — most importantly — **multi-tenant isolation**: an org admin from Org B cannot read, update, or delete Org A's flags, even with a known flag ID.

### 5. Seed demo data (optional)

Instead of clicking through the UI to set up test data every time:

```bash
cd backend
npm run seed
```

Creates "Acme Corp" with an org admin (`admin@acme.com` / `DemoPass123!`) and 3 sample flags.

**Data model / multi-tenancy.** Every `FeatureFlag` document stores an `organization` reference, and the compound index `{ organization, key }` is unique — so `dark_mode` can exist independently in two different orgs, but not twice within one. All org-admin flag routes filter `by req.user.organizationId` taken from the JWT, never from the request body/params, so an admin can't act on another org's data even by guessing an ID.

**Auth.** Super Admin has no signup and no DB record — static credentials from `.env`, per the assignment spec, exchanged for a JWT with `role: 'superadmin'`. Org Admins get a real signup/login with bcrypt-hashed passwords and a JWT carrying their `organizationId` and `role: 'orgadmin'`. End users are intentionally unauthenticated, matching the spec — they just pick their org and a key.

**Role enforcement.** A single `authenticate` middleware verifies the JWT; a separate `requireRole(...)` middleware checks the role. Keeping these separate makes it easy to compose (e.g. a hypothetical route both roles can hit).

**Unknown flags.** Checking a feature key that was never created for that org returns `enabled: false, found: false` rather than a 404 — treating "not configured" as "off" is usually the safer default for a feature-flag consumer.

## What I'd improve with more time

Be ready to name a few of these honestly — the brief says it isn't expected to be production-ready, and reviewers likely want to see you can self-critique:

- **Broader test coverage** — current tests cover auth, tenancy isolation, and key validation; they don't yet cover the Super Admin org-creation flow or concurrent-write edge cases.
- **Schema validation library** — hand-rolled validators (`utils/validators.js`) work but a library like Zod would centralize this and validate at the boundary more declaratively.
- **Refresh tokens** — JWTs currently just expire; no refresh flow.
- **Rate limiting** — login/signup endpoints have no throttling against brute force.
- **Shared UI package** — the 3 frontends duplicate some Tailwind component classes; a shared package would reduce drift.
- **Super Admin editing orgs** — currently create + list only, no update/delete (not required by spec, but a natural next feature).
- **Token-expiry UX** — if a JWT expires mid-session, the frontend doesn't yet auto-redirect to login; it just starts failing requests.

## Self-assessment

| Category | Notes |
|---|---|
| **Performance** | Lightweight for the scale required — no N+1 queries, flags are queried directly by indexed `{organization, key}`. Not load-tested; would need connection pooling tuning and pagination on `GET /flags` before handling large flag counts per org. |
| **Readability & Maintainability** | Routes are grouped by role (superadmin/orgadmin/public), middleware is composable (`authenticate` + `requireRole`), and tenancy-scoping logic is commented inline since it's the part most likely to be reviewed closely. Validation is centralized in `utils/validators.js` rather than duplicated per route. |
| **Stability (edge cases, error handling)** | Centralized error handler in `app.js`; duplicate keys, invalid emails, malformed feature keys, missing/expired tokens, and cross-tenant access attempts are all explicitly handled and tested. Not handled: rate limiting, malformed ObjectId inputs beyond Mongoose's own cast errors. |
| **Testability** | Express app is separated from server startup (`app.js` vs `server.js`) specifically so it can be tested with `supertest` without a running process. Tests use an isolated in-memory MongoDB per run — no shared state, no external DB dependency, safe to run in CI. |

## Screenshots

### Super Admin

![Super Admin Login](screenshots/Super-admin-login.png)

### Super Admin Dashboard

![Super Admin Dashboard](screenshots/Super-admin-dashboard.png)

### Organization Admin Login

![Organization Admin Login](screenshots/Org-admin-login.png)

### Create Feature Flag

![Create Feature Flag](screenshots/Create-feature-flag.png)

### User Application Feature Flag Enabled

![User App](screenshots/User-app-enabled.png)

### User Application Feature Flag Disabled

![User App](screenshots/User-app-disabled.png)
