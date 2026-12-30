# PeoplePay360

PeoplePay360 is an integrated HR and payroll operations platform. It connects employee records, historical contracts, working schedules, attendance, time off, salary configuration, payroll runs, payslips, document delivery, and live reporting in one workflow.

The project consists of a responsive React/Vite client, an Express REST API, and MongoDB persistence via Mongoose.

## Contents

- [Features](#features)
- [Technology](#technology)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the application](#running-the-application)
- [Demo accounts](#demo-accounts)
- [Application workflows](#application-workflows)
- [Roles and permissions](#roles-and-permissions)
- [API overview](#api-overview)
- [Testing](#testing)
- [Documentation](#documentation)
- [Scope and limitations](#scope-and-limitations)

## Features

### Public landing page & authentication

- Asymmetric editorial hero featuring the calligraphic **PeoplePay360** wordmark, a transparent 3D HR character illustration, sweeping organic wave dividers, and sculpted cards with hover morphing.
- Spring-damped scroll animations (`framer-motion`), smooth scrolling, and `prefers-reduced-motion` accessibility support.
- Responsive dual-panel glassmorphism login page (`/login`) sized to fit cleanly inside a single desktop viewport with quick demo access pills.

### HR operations

- Employee master records with department, position, manager, schedule, status, and bank details.
- Kanban and list views with related-record modals whose tabs (**Work**, **Contracts**, **Attendance**, **Time Off**, **Payroll**) pull live data from MongoDB.
- Historical employment contracts with date-aware payroll contract resolution.
- Working schedules with daily start, end, break, and calculated weekly hours.

### Attendance and time off

- Employee self-service check-in and check-out backed directly by live database records.
- Worked-hour calculation and missing check-out exception detection.
- Authorized attendance corrections with audit information.
- Time-off types, allocations, requests, approvals, refusals, cancellations, and balance consumption.
- Employee ownership checks so self-service users only access their own records.

### Payroll

- Salary structures with ordered salary rules (`FIXED`, percentage, and formula calculations).
- Two-step payrun wizard with explicit employee selection.
- Payrun lifecycle: `DRAFT` -> `COMPUTED` -> `VALIDATED` -> `PAID`.
- Individual payslip creation, detail views, and persisted rule lines showing basic pay, allowances, deductions, gross, and net values.
- Blocking payroll warnings for missing or ambiguous contracts and other validation issues.
- Individual PDF payslips and bulk payslip delivery status.

### Reporting, UI & administration

- Executive payroll dashboard and HR management dashboard aggregated from live MongoDB data.
- Fully responsive layout across mobile, tablet, laptop, and desktop viewports (`100dvh` app shell, wrapping pagination, responsive filter & KPI grids).
- Viewport-centered portal modals (`Modal.jsx`) with pinned headers/footers and smooth internal scrolling.
- Smooth route transitions (`.page-fade-in`) inside the authenticated app shell.
- Role-aware navigation, server-side authorization, and user/role administration for authorized users.
- Standard JSON response and error envelopes across the API.

## Technology

| Layer | Technology |
| --- | --- |
| Frontend | React 18, JSX, Vite 5, React Router 6 |
| UI & Motion | Tailwind CSS, Lucide React, Framer Motion |
| Client Data | TanStack Query, React Hook Form, Zod |
| Backend | Node.js (ESM), Express 4 |
| Database | MongoDB with Mongoose 8 |
| Authentication | JWT and bcryptjs |
| Documents | PDFKit |
| Email | Nodemailer / SMTP or development fallback |
| Testing | Vitest, React Testing Library, Supertest |

## Project structure

```text
Odoo-team-96/
├── client/
│   ├── public/               # Logo, hero character PNG, SPA _redirects
│   ├── src/
│   │   ├── app/              # Router, responsive AppLayout, AuthContext, guards
│   │   ├── components/       # Shared UI (portal Modal, Card, Table, Pagination, PayrunWizard)
│   │   ├── features/         # admin, attendance, auth, contracts, employees, payroll, reports, schedules, time-off
│   │   ├── lib/api/          # Client API modules (relative /api proxy in dev)
│   │   ├── pages/            # HeroPage landing page
│   │   ├── styles/           # Tailwind base, custom fonts, smooth & organic card styles
│   │   └── tests/            # Client unit and integration tests
│   ├── .env.production       # Production API base URL
│   ├── vercel.json           # Client deployment config
│   └── vite.config.js        # Dev server (:3000) and /api proxy (:5000)
├── server/
│   ├── src/
│   │   ├── config/           # Env loader and MongoDB connection
│   │   ├── controllers/      # HTTP request handlers
│   │   ├── middleware/       # Auth, RBAC, ownership, response envelope, errors
│   │   ├── models/           # Mongoose schemas
│   │   ├── payroll/          # Rule engine, calculator, contract resolver, warnings
│   │   ├── routes/           # REST route modules
│   │   ├── seed/             # Demo database seeder and cleanup scripts
│   │   ├── services/         # Domain business logic
│   │   ├── tests/            # API, domain, and workflow tests
│   │   ├── app.js            # Express app (includes GET / status & /favicon.ico)
│   │   └── server.js         # HTTP server entry point
│   └── package.json
├── docs/                     # PRD, spec, API contracts, demo script, build notes
├── vercel.json               # Root deployment config
├── .env.example              # Environment variable template
└── package.json              # npm workspaces root scripts
```

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- MongoDB 6 or newer, running locally or accessible via Atlas / connection URI

## Installation

From the repository root:

```bash
npm install
```

Create the root environment file:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

Update `MONGODB_URI` in `.env` with your local or MongoDB Atlas connection string.

> Local `.env`, `.env.local`, `client/.env`, and `server/.env` files are ignored by `.gitignore`—never commit real credentials.

## Configuration

### Backend (`/.env` or `server/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Express server port |
| `NODE_ENV` | `development` | Runtime environment |
| `APP_URL` | `http://localhost:5000` | Server application URL |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/peoplepay360` | MongoDB connection string |
| `JWT_SECRET` | Development fallback | JWT signing secret; replace in production |
| `JWT_EXPIRES_IN` | `1d` | JWT lifetime |
| `SMTP_HOST` | `smtp.ethereal.email` | SMTP host for payslip delivery |
| `SMTP_PORT` | `587` | SMTP port |
| `SMTP_USER` | Empty | SMTP username |
| `SMTP_PASS` | Empty | SMTP password |

### Frontend (`client/.env` / `client/.env.production`)

| Variable | Local Development | Production |
| --- | --- | --- |
| `VITE_API_URL` | Leave empty (uses Vite `/api` proxy to `http://localhost:5000`) | Set in `client/.env.production` to your deployed backend URL |

## Running the application

Start both the backend and frontend concurrently from the repository root:

```bash
npm run dev
```

- **Frontend:** `http://localhost:3000`
- **Backend API root:** `http://localhost:5000` (returns service status JSON)
- **Health check:** `http://localhost:5000/api/health`

Run services individually:

```bash
npm run dev:server
npm run dev:client
```

Production build & preview:

```bash
npm run start --workspace server
npm run build --workspace client
npm run preview --workspace client
```

### Seed demo data

```bash
npm run seed
```

> The seed script clears the PeoplePay360 collections and recreates departments, schedules, employees, users, contracts, salary structures, salary rules, attendance, time-off records, payruns, and payslips. Use it only against a development/demo database.

## Demo accounts

All seeded accounts use the password `Password123!`:

| Email | Role | Access |
| --- | --- | --- |
| `employee@peoplepay.com` | Employee | Self-service attendance and time off |
| `hrmanager@peoplepay.com` | HR Manager | Employees, contracts, schedules, attendance, and leave operations |
| `payrolluser@peoplepay.com` | HR Payroll User | Read salary configuration and operate payroll |
| `payrollmanager@peoplepay.com` | HR Payroll Manager | Full HR and payroll configuration |
| `admin@peoplepay.com` | Admin | Full system and user administration |

Use the **Quick Demo Access** pills on `/login` to switch between seeded accounts (the sidebar demo role switcher is intentionally disabled).

## Application workflows

### Employee onboarding

1. Click **New** on **Employees** to open the **New Employee Account & Contract Setup** modal.
2. Fill in account/profile details (Section 1) and employment contract terms (Section 2). Both employee codes and contract codes support auto-generation.
3. Optional bank details can be added immediately or updated later.

### Attendance and leave

1. Employees check in and check out from **Attendance**; records are saved directly in MongoDB.
2. The server calculates worked hours and flags missing check-outs.
3. Authorized HR users correct exceptions with an audit reason.
4. Employees submit time-off requests against allocations; HR approves or refuses them.

### Payroll

1. Configure salary structures and ordered rules under **Payroll**.
2. Create a payrun via the two-step wizard (structure, period, and selected employees).
3. Compute payslips using period-aware contract resolution.
4. Resolve any blocking warnings before validation.
5. Validate the payrun, mark it paid, download PDFs, or send payslips.

## Roles and permissions

| Role | Main access |
| --- | --- |
| Employee | Own employee, attendance, and time-off records |
| HR Manager | Employees, contracts, schedules, attendance, and time off |
| HR Payroll User | HR Manager access plus payruns and payslips; salary configuration is read-only |
| HR Payroll Manager | Full HR and payroll operations, including salary structures and rules |
| Admin | Full application and user administration |

Authorization is enforced server-side. Hiding frontend controls is only a usability convenience.

## API overview

All successful responses use `{ data, meta? }`. Errors use `{ error: { code, message, fields?, warnings? } }`.

| Resource | Base path | Description |
| --- | --- | --- |
| Root status | `/` | Backend status JSON (`GET /`) |
| Health | `/api` | `GET /api/health` (includes MongoDB connection status) |
| Authentication | `/api/auth` | `POST /api/auth/login`, `GET /api/auth/me` |
| Users | `/api/users` | User and role administration |
| Employees | `/api/employees` | Employee CRUD and related details |
| Schedules | `/api/schedules` | Working schedule CRUD |
| Contracts | `/api/contracts` | Historical contracts and period resolution |
| Attendance | `/api/attendance` | Check-in, check-out, correction, and queries |
| Time off | `/api/time-off` | Types, allocations, requests, and transitions |
| Salary structures | `/api/salary-structures` | Salary structure configuration |
| Salary rules | `/api/salary-rules` | Ordered rule configuration |
| Payruns | `/api/payruns` | Create, compute, validate, pay, and send |
| Payslips | `/api/payslips` | Payslip details, compute, pay, and PDFs |
| Dashboard | `/api/dashboard` | Live KPI and reporting aggregates |

Protected requests require:

```http
Authorization: Bearer <jwt-token>
```

Full request/response contracts are documented in [docs/api-contracts.md](docs/api-contracts.md).

## Testing

```bash
npm run test:server
npm run test:client
```

Focused commands:

```bash
npm test --workspace server -- payroll
npm test --workspace client -- src/tests/payroll
npm run build --workspace client
```

> `server/src/tests/seed/seed.test.js` clears and re-seeds the configured MongoDB database—always point tests at a development/test database, never production data.

## Documentation

- [Developer documentation](docs/DEVELOPER_DOCUMENTATION.md)
- [Product requirements](docs/hackathon-build/PRD.md)
- [Technical specification](docs/hackathon-build/spec.md)
- [Build checklist](docs/hackathon-build/checklist.md)
- [API contracts](docs/api-contracts.md)
- [Five-minute demo script](docs/DEMO_SCRIPT.md)
- [Build notes](docs/hackathon-build/build-notes.md)

## Scope and limitations

PeoplePay360 is a local/demo-ready operations platform. Current scope does not include tax localization, bank transfer execution, biometric/geolocation attendance verification, or multi-country payroll. Some department dropdowns still use shared defaults until a dedicated `/api/departments` endpoint is added. SMTP delivery requires valid credentials; without them, delivery falls back to development logging.

For production deployment, configure a managed MongoDB cluster, rotate `JWT_SECRET`, enable HTTPS, set `VITE_API_URL` to your deployed API, configure a real SMTP provider, and review all authorization policies.
