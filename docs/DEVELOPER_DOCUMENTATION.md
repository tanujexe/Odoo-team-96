# PeoplePay360 — Developer Documentation

A complete technical and functional guide for understanding, maintaining, and extending **PeoplePay360**. Every route, role, folder, and behavior below is verified against the current repository (`Odoo-team-96`).

---

## Table of Contents

1. [What the Platform Does](#1-what-the-platform-does)
2. [Project Roles & Permissions (RBAC)](#2-project-roles--permissions-rbac)
3. [How Every Module Works](#3-how-every-module-works)
4. [Tech Stack — What, Why & How We Use It](#4-tech-stack--what-why--how-we-use-it)
5. [Architecture & Request Flow](#5-architecture--request-flow)
6. [Complete Folder Structure](#6-complete-folder-structure)
7. [Frontend Routes](#7-frontend-routes)
8. [Backend API Reference](#8-backend-api-reference)
9. [Environment, Setup, Seeding & Testing](#9-environment-setup-seeding--testing)
10. [Developer Gotchas & Conventions](#10-developer-gotchas--conventions)

---

## 1. What the Platform Does

**PeoplePay360** is a full-stack HR and Payroll Operations SaaS built as an npm workspaces monorepo (`client` + `server`).

Instead of managing employees, contracts, attendance, leave, and salary spreadsheets separately, every module connects into one pipeline:

```text
Employee Record → Working Schedule → Period-Aware Contract → Attendance & Time Off
        → Salary Structure & Ordered Rules → Payrun Computation → Validation & Approval
        → PDF Payslips & Delivery → Live Executive & HR Dashboards
```

Key capabilities:
- **Self-service for employees:** check in/out, view attendance history, check leave balances, request time off, view own profile/payslips.
- **HR operations:** manage employee master data, onboard accounts + contracts in one modal, manage working schedules, correct attendance exceptions, approve/refuse leave.
- **Payroll operations:** configure salary structures and ordered rules, run a two-step payrun wizard, compute payslips with period-aware contract resolution, catch blocking warnings before validation, mark paid, generate PDFs, and track delivery.
- **System administration:** create/edit/delete users, link user accounts to employee IDs, manage roles.
- **Live analytics:** MongoDB aggregation pipelines power the Payroll Dashboard, HR Management Dashboard, and CSV-exportable Reports page.

---

## 2. Project Roles & Permissions (RBAC)

Authorization is enforced on the **backend** via three middleware layers in `server/src/middleware/`:
- `authenticate.js` — verifies the `Authorization: Bearer <jwt>` token and attaches `req.actor`.
- `authorize.js` (`requireRole(...)`) — checks whether `req.actor.role` is allowed on the route.
- `ownership.js` (`enforceEmployeeSelfService`) — restricts `EMPLOYEE` users so they can only read/modify their own records.

| Role Key | Display Name | Default Landing Route | What They Can Do |
| :--- | :--- | :--- | :--- |
| `EMPLOYEE` | Employee | `/app/attendance` | Own employee profile, check-in/out, own attendance logs, own time-off balances & requests, own payslips. |
| `HR_MANAGER` | HR Manager | `/app/employees` | Full HR operations: employees, contracts & schedules, attendance corrections, time-off types/allocations/approvals, dashboard, payrun visibility. |
| `HR_PAYROLL_USER` | HR Payroll User | `/app/payroll` | HR access plus create/compute/validate/pay payruns and payslips, generate PDFs. **Salary structures & rules are read-only.** |
| `HR_PAYROLL_MANAGER` | HR Payroll Manager | `/app/payroll` | Full HR and payroll access, including creating/editing/deleting salary structures and ordered salary rules. |
| `ADMIN` | Admin | `/app/admin` | Universal access to every module plus exclusive access to `/api/users` (user directory, account creation, role updates, deletion). |

> **Demo switching:** The sidebar demo role switcher has been removed. To test different roles during development, sign out and use the **Quick Demo Access** pills on `/login`. All seeded demo accounts use password `Password123!`.

---

## 3. How Every Module Works

### A. Landing Page (`HeroPage.jsx`) & Authentication (`/login`)
- Public landing page at `/`, `/hero`, and `/landing` built with an asymmetric 3D editorial layout, calligraphic **PeoplePay360** wordmark, transparent `hero-character.png`, organic `SectionWave` dividers, sculpted card shapes (`.organic-card-a`–`d`), and spring-damped `framer-motion` scroll animations.
- Login page at `/login` fits in a single desktop viewport (`100dvh`) and adapts cleanly to mobile/tablet. On successful `POST /api/auth/login`, the JWT is stored in `localStorage` (`peoplepay_token`) and the user object in `peoplepay_session`.
- If any authenticated API call returns `401`, `apiClient` clears both keys and dispatches `peoplepay:unauthorized`, which `AuthContext` catches to log the user out cleanly.

### B. Employees (`client/src/features/employees/`)
- Supports both **Kanban** and **List** views, department filtering, search, pagination, and CSV export.
- Clicking **New** opens the **New Employee Account & Contract Setup** portal modal (`Section 1: Account & Profile Details`, `Section 2: Employment Contract Setup`, `Section 3: Bank Details`).
- Clicking an employee opens the detail view whose tabs (**Work**, **Contracts**, **Attendance**, **Time Off**, **Payroll**) pull live data via React Query (`fetchAttendance`, `fetchTimeOffBalances`, `fetchTimeOffRequests`, `fetchPayslips`) scoped to that employee.

### C. Contracts & Schedules (`client/src/features/contracts/`, `schedules/`)
- Historical contracts store `startDate`, `endDate`, `wage`, `workingSchedule`, and `status`.
- `GET /api/contracts/resolve` resolves the active contract applicable to a given payroll period (`periodStart`, `periodEnd`) and flags missing or ambiguous overlapping contracts as blocking warnings.
- Working schedules define shift rules and weekly hours with a responsive 7-day calendar grid (`grid-cols-2 sm:grid-cols-4 md:grid-cols-7`).

### D. Attendance (`client/src/features/attendance/`)
- Self-service **Check In** / **Check Out** endpoints write directly to MongoDB.
- `fetchAttendance()` returns only real server records when the API succeeds (no mock mixing).
- Missing check-outs are flagged as exceptions; HR/Payroll Managers/Admins can patch them via `PATCH /api/attendance/:id/correction`.

### E. Time Off (`client/src/features/time-off/`)
- Supports leave **types**, **allocations** (balances), and **requests** (`FULL`, `HALF_AM`, `HALF_PM`).
- Approval (`POST /requests/:id/approve`) consumes the matching allocation once via `AllocationConsumption` records; refusal or cancellation tracks status cleanly.

### F. Payroll Engine & Payslips (`client/src/features/payroll/`, `server/src/payroll/`)
- **Salary Structures** group ordered **Salary Rules** (e.g., Basic, HRA, Allowances, EPF, ESI, TDS).
- **Payrun Wizard** (`PayrunWizard.jsx`) creates a payrun in `DRAFT` with explicit employee selection.
- Payrun lifecycle: `DRAFT` → `COMPUTED` → `VALIDATED` → `PAID`.
- Blocking warnings (e.g., missing/ambiguous contracts) prevent validation until resolved.
- **Payslips** persist line-by-line breakdowns (`gross`, `deductions`, `net`, rule lines). `GET /api/payslips/:id/pdf` streams a generated PDF via **PDFKit**, and `POST /api/payruns/:id/send-payslips` triggers **Nodemailer** delivery.

### G. Dashboards & Reports (`client/src/features/reports/`)
- `Dashboard.jsx` renders the **Payroll Dashboard** (5 KPI cards, department cost chart, monthly salary trend SVG, attendance summary, statutory compliance estimates, operational alerts) for Payroll/Admin roles, and the **HR Management Dashboard** for HR Managers.
- `EmployeeDashboard.jsx` provides a self-service view for `EMPLOYEE` users.
- `index.jsx` provides period-filtered reports with CSV export.

### H. Administration (`client/src/features/admin/`)
- Strictly `ADMIN`-only. Manages user accounts, roles, account status, and linking/provisioning employee IDs (`resolveOrCreateEmployee`).

---

## 4. Tech Stack — What, Why & How We Use It

### Frontend (`client/`)
| Tool | Why We Use It | How We Use It |
| :--- | :--- | :--- |
| **React 18 (JSX)** | Component-based UI with fast hooks & portal support. | Feature-sliced modules under `client/src/features/`, shared UI in `components/ui/`, `createPortal` in `Modal.jsx`. |
| **Vite 5** | Instant HMR dev server and fast production bundles. | Configured in `client/vite.config.js` on port `3000` with `/api` proxy to `http://localhost:5000`. |
| **React Router 6** | Nested layouts, route guards, role-based redirects. | `client/src/app/router.jsx` wraps `/app/*` in `<ProtectedRoute>` + `<AppLayout>`. |
| **Tailwind CSS 3** | Rapid, consistent responsive utility styling. | Breakpoint-driven grids (`sm:`, `md:`, `lg:`, `xl:`), custom classes in `client/src/styles/index.css`. |
| **Framer Motion** | Smooth, physics-based animations & scroll choreography. | Spring-damped `useScroll` + `useSpring` on `HeroPage.jsx`, entrance transitions, hover lifts. |
| **TanStack Query (React Query)** | Server-state caching, loading states, background refetch, cache invalidation. | Every feature queries API helpers (`useQuery`) and invalidates affected keys on `useMutation`. |
| **Lucide React** | Crisp, lightweight vector icon set. | Navigation, action buttons, status indicators, modal headers. |
| **React Hook Form + Zod** | Predictable form handling & schema validation. | Validated forms alongside controlled React forms in complex multi-section modals. |

### Backend (`server/`)
| Tool | Why We Use It | How We Use It |
| :--- | :--- | :--- |
| **Node.js (ESM) + Express 4** | Simple, fast REST API sharing JavaScript with the frontend. | `server/src/app.js` attaches middleware, mounts `/api/*` routers, `GET /`, and error handlers. |
| **MongoDB + Mongoose 8** | Flexible document storage with strong aggregation pipelines for dashboards and payroll. | Models in `server/src/models/`, aggregations in `dashboardService.js`, transactions/fallback in `authService.js`. |
| **JWT (`jsonwebtoken`) + `bcryptjs`** | Stateless auth with securely salted password hashes. | Signed on `POST /api/auth/login`, verified in `authenticate.js`, passwords hashed with salt rounds `10`. |
| **Zod** | Runtime request payload validation with structured field errors. | Validators in `server/src/validators/`; `ZodError` is formatted into standard `VALIDATION_ERROR` envelopes in `responseEnvelope.js`. |
| **PDFKit** | Server-side PDF generation without headless browser overhead. | Generates downloadable payslip PDFs in `payslipDocumentService.js`. |
| **Nodemailer** | Standard SMTP email delivery with Ethereal/dev fallback. | Bulk payslip email dispatch from `payruns` route. |
| **Morgan + CORS** | Request logging in dev and cross-origin support for deployed client/API splits. | Attached globally in `server/src/app.js`. |

### Testing & Tooling
| Tool | Why We Use It | How We Use It |
| :--- | :--- | :--- |
| **Vitest** | Fast Vite-native test runner shared by client & server. | `npm run test:client` and `npm run test:server`. |
| **React Testing Library** | Behavior-focused React component tests. | Tests in `client/src/tests/`. |
| **Supertest** | HTTP integration tests against the Express app. | API tests in `server/src/tests/`. |
| **concurrently** | Run frontend and backend together with one command. | `npm run dev` in root `package.json`. |

---

## 5. Architecture & Request Flow

```mermaid
flowchart LR
  Browser["React + Vite Client (:3000)"]
  Proxy["Vite /api Proxy (dev)<br/>or VITE_API_URL (prod)"]
  Express["Express API (:5000)"]
  MW["responseEnvelope -> authenticate<br/>-> requireRole -> enforceEmployeeSelfService"]
  Ctrl["Controllers -> Services<br/>(+ Payroll Engine)"]
  DB[("MongoDB")]

  Browser --> Proxy --> Express --> MW --> Ctrl --> DB
  Ctrl -->|"PDFKit"| Browser
  Ctrl -->|"Nodemailer"| SMTP["SMTP / Ethereal"]
```

### Standard API Response Envelope
Every endpoint uses helpers from `server/src/middleware/responseEnvelope.js`:

- **Success:**
  ```json
  { "data": { ... }, "meta": { ... } }
  ```
- **Error:**
  ```json
  {
    "error": {
      "code": "ERROR_CODE",
      "message": "Human readable message",
      "fields": { "field": "validation error" },
      "warnings": []
    }
  }
  ```

---

## 6. Complete Folder Structure

```text
Odoo-team-96/
├── client/
│   ├── public/
│   │   ├── _redirects              # SPA fallback for static hosts
│   │   ├── hero-character.png      # Transparent 3D character cutout for HeroPage
│   │   └── logo.png                # Brand logo
│   ├── src/
│   │   ├── app/
│   │   │   ├── auth/               # AuthContext.jsx, ProtectedRoute.jsx, authConstants.js
│   │   │   ├── layout/             # AppLayout.jsx (responsive 100dvh shell & drawer)
│   │   │   └── router.jsx          # BrowserRouter routes & RoleBasedRedirect
│   │   ├── components/
│   │   │   ├── ui/                 # Badge, Button, Card, Input, Modal (portal), Pagination, States, Table
│   │   │   ├── CurvedLoop.jsx      # Animated curved marquee text
│   │   │   └── PayrunWizard.jsx    # 2-step payrun creation wizard
│   │   ├── features/
│   │   │   ├── admin/              # User & role administration
│   │   │   ├── attendance/         # Check-in/out, logs, exception corrections
│   │   │   ├── auth/               # Dual-panel glass login page
│   │   │   ├── contracts/          # Historical contracts & resolver tester
│   │   │   ├── employees/          # Directory (kanban/list), create modal, live detail tabs
│   │   │   ├── payroll/            # Structures, rules, payruns, payslips & PDF actions
│   │   │   ├── reports/            # Dashboard.jsx, EmployeeDashboard.jsx, Reports index
│   │   │   ├── schedules/          # Working schedule editor
│   │   │   └── time-off/           # Types, allocations, requests & approval workflow
│   │   ├── lib/
│   │   │   ├── api/                # client.js + one module per backend domain
│   │   │   └── utils.js            # cn(), formatCurrency(), formatDate(), formatRoleLabel()
│   │   ├── pages/
│   │   │   └── HeroPage.jsx        # Public marketing landing page
│   │   ├── styles/
│   │   │   └── index.css           # Tailwind base, fonts, smooth scroll, .page-fade-in, .organic-card-*
│   │   └── tests/                  # Vitest + RTL client tests
│   ├── .env                        # Local only (ignored): keep VITE_API_URL empty for Vite proxy
│   ├── .env.production             # Deployed backend API URL
│   ├── vercel.json                 # Vercel SPA rewrite rules
│   └── vite.config.js              # Dev server port 3000 & /api proxy to port 5000
├── server/
│   ├── src/
│   │   ├── config/                 # env.js (loads root or server .env), db.js (Mongoose connect)
│   │   ├── controllers/            # Thin HTTP handlers calling services
│   │   ├── middleware/             # authenticate, authorize, ownership, responseEnvelope
│   │   ├── models/                 # User, Employee, Department, WorkingSchedule, Contract, Attendance,
│   │   │                           # TimeOffType, TimeOffAllocation, TimeOffRequest, AllocationConsumption,
│   │   │                           # SalaryStructure, SalaryRule, Payrun, Payslip, AuditLog
│   │   ├── payroll/                # Calculator, rule evaluation, contract resolution, warnings
│   │   ├── routes/                 # One Express Router per REST resource
│   │   ├── seed/                   # index.js (full demo seed) + maintenance scripts
│   │   ├── services/               # All business logic & MongoDB aggregations
│   │   ├── validators/             # Zod schemas
│   │   ├── tests/                  # Vitest + Supertest integration & unit tests
│   │   ├── app.js                  # Express app setup (mounts GET /, /favicon.ico, /api/*)
│   │   └── server.js               # Connects DB & starts HTTP listener
│   └── package.json
├── docs/                           # PRD, spec, API contracts, demo script & this doc
├── .env.example                    # Template for backend environment variables
├── .gitignore                      # Ignores node_modules, dist, .env, client/.env, server/.env
├── vercel.json                     # Root Vercel config
├── package.json                    # npm workspaces & root scripts
└── README.md                       # Quick-start overview
```

---

## 7. Frontend Routes

Defined in `client/src/app/router.jsx`:

| Path | Component | Access |
| :--- | :--- | :--- |
| `/` , `/hero` , `/landing` | `HeroPage` | Public |
| `/login` | `LoginFeature` | Public |
| `/app` | `RoleBasedRedirect` | Authenticated (redirects by role) |
| `/app/dashboard` | `DashboardFeature` | Authenticated (renders HR, Payroll, or Employee view) |
| `/app/employees/*` | `EmployeesFeature` | All authenticated roles (self-scoped for `EMPLOYEE`) |
| `/app/contracts/*` | `ContractsFeature` | `ADMIN`, `HR_PAYROLL_MANAGER`, `HR_PAYROLL_USER`, `HR_MANAGER` |
| `/app/attendance/*` | `AttendanceFeature` | All authenticated roles |
| `/app/time-off/*` | `TimeOffFeature` | All authenticated roles |
| `/app/payroll/*` | `PayrollFeature` | `ADMIN`, `HR_PAYROLL_MANAGER`, `HR_PAYROLL_USER` |
| `/app/reports/*` | `ReportsFeature` | `ADMIN`, `HR_PAYROLL_MANAGER`, `HR_PAYROLL_USER` |
| `/app/admin/*` | `AdminFeature` | `ADMIN` only |
| `*` | `NotFound` | Public 404 fallback |

Legacy root URLs (`/employees`, `/contracts`, `/attendance`, `/time-off`, `/payroll`, `/reports`, `/admin`, `/dashboard`) automatically redirect to their `/app/*` equivalents.

---

## 8. Backend API Reference

Base URL in development: `http://localhost:5000` (frontend calls `/api/...` via Vite proxy).
All `/api/*` routes except `GET /api/health` and `POST /api/auth/login` require `Authorization: Bearer <jwt>`.

### Root & Health
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Service status JSON (`{ status, service, health }`) |
| `GET` | `/favicon.ico` | Public | `204 No Content` |
| `GET` | `/api/health` | Public | API + MongoDB connection status |

### Auth (`/api/auth`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password, returns `{ user, token }` |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile from JWT |

### Users (`/api/users`) — `ADMIN` only
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | `ADMIN` | List all user accounts with linked employee |
| `POST` | `/api/users` | `ADMIN` | Create user (optionally auto-creating employee & contract) |
| `PATCH` | `/api/users/:id` | `ADMIN` | Update user status, role, or linked employee |
| `PATCH` | `/api/users/:id/role` | `ADMIN` | Update user role (Super Admin account is protected) |
| `DELETE` | `/api/users/:id` | `ADMIN` | Cascade delete user & linked employee records |

### Employees (`/api/employees`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/employees` | Authenticated (self-scoped for `EMPLOYEE`) | List employees |
| `GET` | `/api/employees/:id` | Authenticated (self-scoped for `EMPLOYEE`) | Get single employee details |
| `POST` | `/api/employees` | `HR_MANAGER`, `HR_PAYROLL_USER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Create employee |
| `PATCH` | `/api/employees/:id` | Authenticated (self-scoped for `EMPLOYEE`) | Update employee |

### Schedules (`/api/schedules`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/schedules` | Authenticated | List working schedules |
| `GET` | `/api/schedules/:id` | Authenticated | Get schedule details |
| `POST` | `/api/schedules` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Create working schedule |
| `PATCH` / `PUT` | `/api/schedules/:id` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Update working schedule |

### Contracts (`/api/contracts`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/contracts/resolve` | Authenticated | Resolve applicable contract for employee + period |
| `GET` | `/api/contracts` | Authenticated | List contracts |
| `GET` | `/api/contracts/:id` | Authenticated | Get contract details |
| `POST` | `/api/contracts` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Create contract |
| `PATCH` | `/api/contracts/:id` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Update contract |

### Attendance (`/api/attendance`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/attendance` | Authenticated (self-scoped for `EMPLOYEE`) | List attendance logs |
| `POST` | `/api/attendance/check-in` | Authenticated (self-scoped) | Clock in |
| `POST` | `/api/attendance/check-out` | Authenticated (self-scoped) | Clock out (open shift) |
| `POST` | `/api/attendance/:id/check-out` | Authenticated (self-scoped) | Clock out specific record |
| `PATCH` | `/api/attendance/:id/correction` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Correct attendance with audit trail |

### Time Off (`/api/time-off`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/time-off/balances` | Authenticated (self-scoped) | Leave balances by type |
| `GET` | `/api/time-off/types` | Authenticated | List leave types |
| `POST` | `/api/time-off/types` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Create leave type |
| `GET` | `/api/time-off/allocations` | Authenticated (self-scoped) | List leave allocations |
| `POST` | `/api/time-off/allocations` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Create leave allocation |
| `GET` | `/api/time-off/requests` | Authenticated (self-scoped) | List time-off requests |
| `POST` | `/api/time-off/requests` | Authenticated (self-scoped) | Submit time-off request |
| `POST` | `/api/time-off/requests/:id/approve` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Approve request & consume balance |
| `POST` | `/api/time-off/requests/:id/refuse` | `HR_MANAGER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Refuse request |
| `POST` | `/api/time-off/requests/:id/cancel` | Authenticated | Cancel request |

### Salary Structures (`/api/salary-structures`) & Rules (`/api/salary-rules`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/salary-structures` / `/:id` | Authenticated | List / get structures |
| `POST` / `PATCH` / `DELETE` | `/api/salary-structures` / `/:id` | `HR_PAYROLL_MANAGER`, `ADMIN` | Create / update / delete structure |
| `GET` | `/api/salary-rules` / `/:id` | Authenticated | List / get rules |
| `POST` / `PATCH` / `DELETE` | `/api/salary-rules` / `/:id` | `HR_PAYROLL_MANAGER`, `ADMIN` | Create / update / delete rule |

### Payruns (`/api/payruns`)
All require one of: `HR_PAYROLL_USER`, `HR_PAYROLL_MANAGER`, `HR_MANAGER`, `ADMIN` (plus `SUPER_ADMIN` where referenced).

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/payruns/eligible-employees` | Employees eligible for payrun period |
| `GET` | `/api/payruns` | List payruns |
| `GET` | `/api/payruns/:id` | Get payrun + its payslips |
| `POST` | `/api/payruns` | Create payrun (`DRAFT`) |
| `POST` | `/api/payruns/:id/compute` | Compute payslips & warnings |
| `POST` | `/api/payruns/:id/validate` | Validate payrun (blocked if blocking warnings exist) |
| `POST` | `/api/payruns/:id/pay` | Mark payrun paid |
| `POST` | `/api/payruns/:id/send-payslips` | Bulk send payslip emails |

### Payslips (`/api/payslips`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/payslips` | Authenticated (self-scoped) | List payslips |
| `GET` | `/api/payslips/:id` | Authenticated (self-scoped) | Get payslip with rule lines |
| `GET` | `/api/payslips/:id/pdf` | Authenticated | Stream PDFKit payslip PDF |
| `POST` | `/api/payslips` | `ADMIN`, `HR_PAYROLL_MANAGER`, `HR_PAYROLL_USER` | Create standalone payslip |
| `POST` | `/api/payslips/:id/compute` | `ADMIN`, `HR_PAYROLL_MANAGER`, `HR_PAYROLL_USER` | Compute single payslip |
| `POST` | `/api/payslips/:id/pay` | `ADMIN`, `HR_PAYROLL_MANAGER`, `HR_PAYROLL_USER` | Mark single payslip paid |

### Dashboard (`/api/dashboard`)
| Method | Endpoint | Auth / Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard` | `HR_MANAGER`, `HR_PAYROLL_USER`, `HR_PAYROLL_MANAGER`, `ADMIN` | Aggregated KPIs, department cost chart, monthly salary trends, attendance summary, compliance figures, and operational alerts |

---

## 9. Environment, Setup, Seeding & Testing

```bash
# 1. Install all workspace dependencies
npm install

# 2. Configure root .env (copy from .env.example and set MONGODB_URI)
# Leave VITE_API_URL empty in client/.env for local dev so Vite proxies /api -> :5000

# 3. Seed demo collections (dev/demo DB only!)
npm run seed

# 4. Run backend (:5000) and frontend (:3000) together
npm run dev

# 5. Build frontend for production
npm run build --workspace client

# 6. Run tests
npm run test:server
npm run test:client
```

---

## 10. Developer Gotchas & Conventions

1. **Never commit `.env` files:** `.gitignore` ignores `.env`, `.env.local`, `client/.env`, and `server/.env`. Keep `MONGODB_URI` and `JWT_SECRET` strictly local or in host environment secrets.
2. **Local API proxy (`VITE_API_URL`):** If `client/.env` sets `VITE_API_URL` to a remote URL (like Render), your local frontend bypasses the Vite `/api` proxy and talks to the remote server. Keep `client/.env` empty locally; production builds read `client/.env.production`.
3. **Always restart Vite after `.env` changes:** Vite only reads `.env` values on startup.
4. **Always render modals via `Modal.jsx` (portal):** Never wrap a `position: fixed` modal inside an element with `transform` or `will-change: transform` (like animation wrappers)—`Modal.jsx` uses `createPortal(..., document.body)` specifically to avoid viewport clipping.
5. **Test DB safety:** `server/src/tests/seed/seed.test.js` clears and re-seeds the database configured in `.env`. Always point tests at a dedicated dev/test database.
6. **Avoid `mix-blend-multiply` inside Framer Motion layers:** Framer Motion transforms create isolated CSS stacking contexts. Use true transparent PNG assets (like `client/public/hero-character.png`) when layering over colored shapes.
7. **Adding a new department API:** Some dropdowns (`admin`, `employees`, `ContractFormViewModal`, `Dashboard`) currently fall back to `mockDepartments` because there is no dedicated `/api/departments` router yet—adding that route is the cleanest next step if departments need full CRUD from the UI.
8. **Current test suite note:** In the latest test run, server tests were `66/67` passing (one outdated `alerts.length` expectation in `dashboard.test.js` because bank-integrity warnings were added), and client tests had `35/43` passing (outdated UI text assertions after redesigns).
