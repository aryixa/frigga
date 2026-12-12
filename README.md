# Frigga Tracker — Service Health & Incident Status Tracker

## 1. Project Name and Description

**Frigga Tracker** is a full-stack internal incident-management and service health tracking dashboard built with the MERN stack (MongoDB, Express.js, React, Node.js). It provides real-time visibility into monitored services, deterministic parent-child status synchronization during active outages, chronological incident response timelines, and role-based access control (RBAC) for administrators and on-call engineers.

---

## 2. Features and Functionality

### Role-Based Access Control (RBAC)
* **Pre-Configured Demo Accounts with 1-Click Login:** Demo accounts are pre-configured in `server/routes/authRoutes.js` (so you can log in immediately without running `seed.js`), with permissions enforced at both the React UI layer and Express API middleware (`requireRole` / `requireAdmin` via the `x-user-role` header):
  * **Admin (`admin@frigga` / `admin123`):** Full privileges to register new cloud services, delete retired services, and report or update incidents.
  * **Engineer (`engineer@frigga` / `eng123`):** Can report incidents, simulate outages, and post timeline updates, while service creation and deletion endpoints return `403 Forbidden` (and service creation/deletion controls are hidden in the UI).

### Service Monitoring & Filtering
* **Real-Time Service Grid:** Displays monitored services across `Production`, `Staging`, and `Development` environments with color-coded health badges (`Operational`, `Degraded`, `Outage`).
* **Debounced Search & Multi-Criteria Filtering:** Filter services by environment or operational status, search services by name or description using a custom `useDebounce` hook (`300ms` delay), and search or filter the Incident Feed by title, service, severity, status, or timeline notes.

### Incident Lifecycle & Automated Status Synchronization
* **Deterministic Status Precedence Engine:** Whenever an incident is created, updated, or deleted, `recalculateServiceStatus(serviceId)` in `server/services/statusSyncService.js` recalculates the parent service's health using strict severity precedence:

| Active Incident Conditions (`status !== 'Resolved'`) | Resulting Service Status |
| :--- | :--- |
| At least one active **Critical** incident | `Outage` |
| No `Critical`, but at least one active **High** or **Medium** incident | `Degraded` |
| Only active **Low** incidents, or zero active incidents | `Operational` |

* **Chronological Timeline Notes & Reopening:** Responders append timestamped updates (`Investigating`, `Identified`, `Monitoring`, `Resolved`) stored as embedded `timelineNotes` subdocuments. Timeline updates on `Resolved` incidents are blocked (`400 Bad Request`) unless a `PATCH`/`PUT` payload explicitly transitions the incident back to an active status (`Investigating`, `Identified`, or `Monitoring`).
* **Referential Integrity & Cascade Cleanup:** Deleting a service with active incidents is blocked (`409 Conflict`). Deleting a service that has only `Resolved` incidents cleanly deletes those historical `Resolved` records before removing the service.

---

## 3. Technologies Used

* **Frontend:** React 18, Vite, Tailwind CSS, Lucide React icons, Fetch API (`client/src/services/api.js`)
* **Backend:** Node.js, Express.js
* **Database:** MongoDB, Mongoose ODM
* **Testing:** Jest, Supertest
* **AI Development & Code Intelligence:** Code0 & Google Antigravity IDE

---

## 4. Application Architecture

The application follows a layered client-server architecture separating routing, RBAC/error middleware, status synchronization logic, and Mongoose models:

```mermaid
flowchart LR
    subgraph Client ["React Frontend (/client)"]
        direction LR
        UI["Dashboard & Modals<br/>(LoginPage, ServiceGrid,<br/>IncidentFeed, IncidentModal)"]
        App["App.jsx<br/>(Auth State &<br/>Orchestration)"]
        API["services/api.js<br/>(Centralized HTTP,<br/>x-user-role & Error Parser)"]
        UI <--> App <--> API
    end

    subgraph Server ["Express Backend (/server)"]
        direction LR
        Routers["Express Routers<br/>(/api/auth, /api/services,<br/>/api/incidents)"]
        MW["Middleware<br/>(requireAdmin, asyncHandler,<br/>errorMiddleware)"]
        Ctrl["Controllers & Services<br/>(serviceController, incidentController,<br/>recalculateServiceStatus)"]
        Models["Mongoose Models<br/>(Service.js & Incident.js)"]

        Routers --> MW --> Ctrl --> Models
    end

    subgraph DB ["MongoDB Atlas"]
        direction TB
        SCol[("services<br/>collection")]
        ICol[("incidents<br/>collection")]
    end

    API <-->|"REST JSON (HTTP)"| Routers
    Models <--> SCol
    Models <--> ICol
```

```text
frigga/
├── client/                          # React + Vite + Tailwind frontend
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js               # Proxies /api -> http://localhost:5000 in dev
│   └── src/
│       ├── components/              # LoginPage, FilterBar, ServiceGrid, ServiceCard,
│       │                            # AddServiceModal, IncidentFeed, IncidentModal
│       ├── hooks/                   # useDebounce.js
│       ├── services/                # api.js (centralized client + x-user-role header)
│       ├── utils/                   # statusStyles.js
│       ├── App.jsx
│       └── main.jsx
├── server/                          # Node.js + Express backend
│   ├── config/
│   │   └── db.js                    # MongoDB connection (MONGO_URI || MONGODB_URI)
│   ├── controllers/
│   │   ├── incidentController.js
│   │   └── serviceController.js
│   ├── middleware/
│   │   ├── asyncHandler.js
│   │   ├── errorMiddleware.js
│   │   └── roleMiddleware.js
│   ├── models/
│   │   ├── Incident.js              # Incident schema + embedded timelineNotes
│   │   └── Service.js               # Service schema + status sync helpers
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── incidentRoutes.js
│   │   └── serviceRoutes.js
│   ├── services/
│   │   └── statusSyncService.js     # Centralized precedence recalculation
│   ├── tests/                       # Jest + Supertest test suite
│   │   ├── auth.test.js
│   │   ├── incident.test.js
│   │   └── middleware.test.js
│   ├── .env.example
│   ├── index.js                     # Express app entry point
│   ├── package.json
│   └── seed.js                      # Seeds 5 services and 3 sample incidents
├── docs/
│   └── screenshots/                 # Dashboard, timeline, CodeZero graph, and test screenshots
│       ├── code0-graph.png
│       ├── dashboard-overview.png
│       ├── incident-timeline.png
│       └── tests-passing.png
├── .gitignore
├── package.json
└── README.md
```

### API Endpoints Overview

| Method | Endpoint | Access Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check returning server status and uptime |
| `POST` | `/api/auth/login` | Public | Authenticates demo Admin or Engineer credentials |
| `GET` | `/api/services` | Admin, Engineer | Lists services with optional `environment` and `status` query filters |
| `GET` | `/api/services/:id` | Admin, Engineer | Retrieves a single service by ID |
| `POST` | `/api/services` | **Admin Only** | Registers a new monitored service (`403` for Engineer) |
| `PATCH` / `PUT` | `/api/services/:id` | Admin, Engineer | Updates service details |
| `DELETE` | `/api/services/:id` | **Admin Only** | Deletes a service (`409` if active incidents exist; deletes `Resolved` incidents first) |
| `GET` | `/api/incidents` | Admin, Engineer | Lists incidents populated with `serviceId` (supports `status`, `severity`, `serviceId` filters) |
| `GET` | `/api/incidents/:id` | Admin, Engineer | Retrieves a single incident populated with `serviceId` |
| `POST` | `/api/incidents` | Admin, Engineer | Reports a new incident and recalculates parent service status |
| `POST` | `/api/incidents/simulate` | Admin, Engineer | Simulates a `Critical` incident (`Elevated 5xx Error Rate`) on an existing service and recalculates parent service status |
| `PATCH` / `PUT` | `/api/incidents/:id` | Admin, Engineer | Updates incident status/details, optionally appends timeline notes, and syncs parent service |
| `POST` | `/api/incidents/:id/timeline` | Admin, Engineer | Appends a timeline note, updates incident status, and syncs parent service |
| `DELETE` | `/api/incidents/:id` | Admin, Engineer | Deletes an incident and recalculates parent service status |

---

## 5. Setup and Installation Instructions

### Prerequisites

* **Node.js** (v18+ recommended; verified with v22.16.0)
* **MongoDB** (Local MongoDB Community Server or a MongoDB Atlas connection URI)
* **Git**

### Step 1: Clone the Repository

```bash
git clone https://github.com/aryixa/frigga.git
cd frigga
```

### Step 2: Configure Backend Environment Variables

```bash
cd server
npm install
cp .env.example .env
```

Open `server/.env` and configure your MongoDB URI and port:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/frigga
```

(`server/config/db.js` supports either `MONGO_URI` or `MONGODB_URI`.)

### Step 3: Seed Sample Data (Optional)

Populate the database with 5 realistic cloud services (`Auth API`, `Payment Gateway`, `Primary Postgres`, `Redis Cache`, `Worker Queue`) and 3 sample incidents with timeline notes:

```bash
node seed.js
```

### Step 4: Install Frontend Dependencies

```bash
cd ../client
npm install
```

In development, `client/vite.config.js` proxies `/api` requests to `http://localhost:5000`. If deploying the frontend against a separate API host, optionally set `VITE_API_BASE_URL` in `client/.env`.

---

## 6. Instructions to Run the Application

### Start the Backend Server

From the `/server` directory:

```bash
npm run dev
```

Or from the repository root:

```bash
npm start
```

The Express API listens on `http://localhost:5000` (or the configured `PORT`).

### Start the Frontend Development Server

From the `/client` directory (in a separate terminal):

```bash
npm run dev
```

Open the local URL printed by Vite (`http://localhost:5173`) in your browser. Use the **Quick Login as Admin** or **Quick Login as Engineer** buttons on the login screen to test both role workflows.

### Run the Automated Test Suite

From the `/server` directory (ensure MongoDB is reachable via `MONGODB_TEST_URI` or `mongodb://127.0.0.1:27017/frigga_test` for the integration suite):

```bash
npm test
```

This runs Jest (`jest --runInBand tests`) with **30 passing tests across 3 test suites** (`auth.test.js`, `incident.test.js`, and `middleware.test.js`), validating authentication/RBAC enforcement (`403`), status precedence rules, active-incident deletion guards (`409`), timeline update rules (`400`), and centralized error handling.

---

## 7. Screenshots

### 1. Service Dashboard & Active Incident Filtering

![Service Dashboard and Cloud Services Grid](docs/screenshots/dashboard-overview.png)

### 2. Incident Timeline & Status Synchronization

![Incident Feed and Timeline Notes](docs/screenshots/incident-timeline.png)

### 3. CodeZero Architecture & Function Call Graph

![CodeZero Architecture and Module Dependency Graph](docs/screenshots/code0-graph.png)

### 4. Automated Integration Test Suite (`npm test`)

![Automated Integration Test Suite Passing 30 Tests](docs/screenshots/tests-passing.png)

---

## 8. AI Development Experience — Using Code0

Throughout development, **Code0 (CodeZero VS Code Extension)** and **Google Antigravity IDE** were used for architectural planning, refactoring, static edge-case auditing, and automated test generation. Every schema constraint, status transition rule, and middleware response was verified via local API smoke tests, production Vite builds, and Jest + Supertest checks.

---

## 9. Specific Tasks Completed with Code0

### Activity 1: Backend Architecture Planning & Schema Scaffolding (Planned Mode)

* **How Code0 Helped:** Mapped out the modular Express layout and generated Mongoose schemas for `Service` and `Incident` (including embedded `timelineNotes` subdocuments and strict `enum` constraints for environments, severities, and statuses).
* **Independent Verification:** Audited both schemas to verify `{ timestamps: true }` was enabled, confirmed `serviceId` references `Service`, and verified `server/seed.js` populates 5 services and 3 incidents cleanly.
* **Final Outcome:** Established a clean `config / models / controllers / routes / services` backend structure.

### Activity 2: Centralized Error Handling & Async Abstraction

* **How Code0 Helped:** Eliminated repetitive `try/catch` boilerplate across controllers by introducing `server/middleware/asyncHandler.js` and centralized error handling in `server/middleware/errorMiddleware.js` for Mongoose `CastError`, `ValidationError`, and duplicate key (`11000`) errors.
* **Independent Verification:** Tested invalid ObjectIds (`/api/services/invalid-id`), missing required fields, and unit tests in `server/tests/middleware.test.js` to confirm structured `400`/`404` JSON responses.
* **Final Outcome:** Uniform JSON error formatting across all API endpoints.

### Activity 3: Frontend API Service Layer & Debounced Search Refactoring

* **How Code0 Helped:** Centralized frontend `fetch` calls in `client/src/services/api.js` (automatically attaching the `x-user-role` header from `localStorage`) and introduced the `useDebounce` hook (`client/src/hooks/useDebounce.js`) for the service search input alongside a dedicated Incident Feed search bar.
* **Independent Verification:** Verified `vite build` passes cleanly and inspected role-gated UI and API headers across Admin and Engineer logins.
* **Final Outcome:** Decoupled React components from HTTP transport details and added smooth debounced filtering.

### Activity 4: Edge-Case Audit & Refactoring to Explicit Status Precedence (`@Bug Hunter`)

* **How Code0 Helped:** Audited incident mutation paths and refactored status synchronization into `recalculateServiceStatus(serviceId)` in `server/services/statusSyncService.js` with explicit severity precedence (`Critical` → `Outage`, `High`/`Medium` → `Degraded`, `Low`/none → `Operational`), plus cascade deletion of `Resolved` incidents when deleting an eligible service.
* **Independent Verification:** Verified multi-incident scenarios (e.g., resolving a `Critical` incident while a `Medium` incident remained open kept the service in `Degraded` rather than prematurely resetting to `Operational`).
* **Final Outcome:** Deterministic parent-child service status consistency across create, update, reopen, and delete flows.

### Activity 5: Automated API & RBAC Integration Testing (@Test Writer)

* **How Code0 Helped:** Added Jest + Supertest tests across `server/tests/auth.test.js`, `server/tests/incident.test.js`, and `server/tests/middleware.test.js` covering RBAC enforcement (`403`), severity precedence, reopening resolved incidents with notes in a single `PATCH`, `409 Conflict` service deletion guards, and error middleware behavior.
* **Independent Verification:** Verified `npm test` passes all **30 tests across 3 test suites** (`incident.test.js`, `auth.test.js`, `middleware.test.js`) and confirmed `afterAll` cleanup hooks remove test records after suite execution.
* **Final Outcome:** Repeatable automated test coverage for status synchronization, error handling, and Admin/Engineer access rules.

### Code0 (`frigga.code0`) Product Observations & Suggestions

1. **Multi-IDE / External File Change Syncing:**
   - *Observation:* When generating or editing frontend components in a companion panel (Google Antigravity) alongside VS Code, CodeZero's file explorer and Code Graph required a manual refresh to pick up newly created files.
   - *Suggestion:* Add an automatic file-system watcher (or Git-hook listener) in the VS Code extension so external file additions re-index into Code Graph automatically.
2. **Provider Rate-Limit Visibility in Planned Mode:**
   - *Observation:* Free-tier model providers (such as OpenRouter) can hit daily request caps mid-session while executing multi-step plans.
   - *Suggestion:* Display a lightweight remaining-request indicator or graceful fallback prompt before starting a multi-task Planned Mode run so developers can switch providers cleanly mid-workflow.
3. **One-Click Graph Export for Documentation:**
   - *Observation:* CodeZero's dependency graph was helpful for tracing frontend API calls through Express controllers to Mongoose models, but capturing it for `README.md` required manual screen cropping.
   - *Suggestion:* Add a built-in **"Export Graph as PNG / SVG"** button directly inside the CodeZero Graph toolbar for easy architecture documentation.
4. **Specialist Agent Guardrails (`@Bug Hunter` & `@Test Writer`):**
   - *Observation:* Specialist agents worked well for spotting missing edge cases (like orphaned `Resolved` incidents on service deletion) and scaffolding Supertest suites, though generated test assertions occasionally needed manual alignment with custom middleware error formats.
   - *Suggestion:* Allow `@Test Writer` to auto-read `errorMiddleware.js` first so generated assertions match the project's exact HTTP status codes and JSON error keys on the first pass.

---

## Known Limitations & Engineering Trade-Offs

* **Demo Authentication vs. Production Auth:** Uses pre-configured demo credentials and header-based role validation (`x-user-role`) stored in `localStorage` (`frigga_user`) to keep setup frictionless for evaluation. Service metadata updates (`PATCH` / `PUT /api/services/:id`) currently rely on authenticated dashboard role gating rather than route-level `requireAdmin` middleware. A production deployment would replace this with signed HTTP-only JWTs, full route-level RBAC, and an OAuth2/OIDC identity provider.
* **Single-Node Status Recalculation:** Parent service status recalculation runs inside `statusSyncService.js` rather than a multi-document MongoDB replica-set transaction so the app runs out-of-the-box on standalone local MongoDB instances. Under heavy concurrent writes, optimistic concurrency versioning (`__v`) or replica-set transactions would be added.
* **Hard Cascade Deletion:** Deleting a service removes its `Resolved` incidents to maintain referential integrity without dangling IDs; an enterprise compliance setup would use soft-deletion (`archivedAt`) to retain historical audit trails.
