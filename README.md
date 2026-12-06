<div align="center">

<img src="./docs/banner.svg" alt="FinDash Banner" width="100%" />

<br />
<br />

<!-- Tech Stack Logos & Color Badges -->
<p>
  <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Framer_Motion-15-0055FF?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/Node.js-Express_5-1E293B?style=for-the-badge&logo=express&logoColor=10B981" alt="Node.js and Express 5" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-023430?style=for-the-badge&logo=mongodb&logoColor=00ED64" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Gemini_AI-@google/genai-1A1B26?style=for-the-badge&logo=googlegemini&logoColor=8E75B2" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Jest-Supertest-C21325?style=for-the-badge&logo=jest&logoColor=white" alt="Jest & Supertest" />
</p>

<p>
  <a href="#live-demo">
    <img src="https://img.shields.io/badge/Live_Demo-Google_Cloud_Run-10B981?style=for-the-badge&logo=googlecloud&logoColor=white" alt="Live Demo" />
  </a>
  <a href="#system-architecture">
    <img src="https://img.shields.io/badge/Architecture-Mermaid_Diagrams-6366F1?style=for-the-badge&logo=mermaid&logoColor=white" alt="Architecture" />
  </a>
  <a href="#quick-start">
    <img src="https://img.shields.io/badge/Quick_Start-Run_Locally-0EA5E9?style=for-the-badge&logo=gnubash&logoColor=white" alt="Quick Start" />
  </a>
  <a href="#api-reference">
    <img src="https://img.shields.io/badge/REST_API-/api/v1-F59E0B?style=for-the-badge&logo=openapiinitiative&logoColor=white" alt="API Reference" />
  </a>
</p>

<p>
  <a href="#key-features">Features</a> •
  <a href="#system-architecture">Architecture</a> •
  <a href="#automated-ai-audit-flow">AI Audit Flow</a> •
  <a href="#role-based-access-control">RBAC</a> •
  <a href="#quick-start">Quick Start</a> •
  <a href="#api-reference">API</a> •
  <a href="#testing">Tests</a>
</p>

</div>

---

**FinDash** is a full-stack financial operations platform designed for teams that need role-scoped ledger management, monthly category budgets, immutable audit trails, and automated Gemini-powered anomaly detection in a single workspace.

<a id="live-demo"></a>
> [!NOTE]
> **Live Demo**
> Replace the placeholder link below with your active public Google Cloud Run URL from **Google Cloud Console -> Cloud Run -> Services -> FinDash** (or republish via AI Studio Share to activate the shared preview URL):
>
> 🔗 **Public App URL:** `https://<your-active-cloud-run-service>.run.app`

---

<a id="key-features"></a>
## ✨ Key Features

| Module | What It Does |
| :--- | :--- |
| 🔐 **Role-Based Access Control** | Enforces `viewer`, `analyst`, and `admin` roles at both the Express middleware layer and React Router layer, with active/inactive status checks and one-time admin bootstrap. |
| 📒 **Financial Ledger & Safe CSV Export** | Full CRUD for income and expense transactions with filtering (type, category, date range), sorting, pagination, and RFC-4180 formula-safe CSV export. |
| 📊 **Live Cashflow Analytics & Budgets** | Tracks income, expenses, net balance, category distribution, monthly cashflow trends, budget caps, and burn-rate insights via Recharts. |
| 🤖 **Automated Gemini Forensic Auditing** | Queues debounced background Gemini scans after ledger changes to flag outliers and suspicious patterns, surfaces discrepancy badges in the UI, and preserves analyst triage state (`open` / `acknowledged` / `dismissed`). |
| 🧾 **AI Smart Capture & Executive Briefs** | Parses unstructured text or receipt details into pre-filled transaction drafts with confidence scores, and generates leadership summaries on demand. |
| 🛡️ **Immutable Audit Trail** | Records every create, update, delete, budget change, user mutation, and AI scan action with actor attribution. |
| 🌓 **Modern SaaS UI & Theme Switcher** | Animated Framer Motion landing page, FAQ accordion, responsive sidebar workspace, and persistent Light / Dark mode powered by Tailwind CSS v4. |
| ⚡ **Zero-Config Startup** | Automatically derives allowed CORS origins from platform URLs and same-origin proxy headers, and falls back seamlessly to an in-memory store when MongoDB isn't configured. |

---

<a id="system-architecture"></a>
## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Client["🖥️ React 19 + Vite 8 SPA"]
        direction TB
        LP["Landing Page<br/>(Framer Motion + SEO)"]
        WS["Workspace Shell<br/>(Light / Dark Theme)"]
        UI["Dashboard · Records · Insights<br/>Audit Log · Users"]
        LP --> WS --> UI
    end

    subgraph Security["🛡️ Express 5 API Gateway (/api/v1)"]
        direction TB
        CORS["Dynamic Same-Origin<br/>& Allowlist CORS"]
        AUTH["JWT Auth + Active Check<br/>+ RBAC Middleware"]
        ZOD["Zod Request Validation"]
        CORS --> AUTH --> ZOD
    end

    subgraph Modules["⚙️ Domain Services"]
        direction TB
        LEDGER["Records & Safe CSV"]
        BUDGET["Budgets & Insights Engine"]
        AUDIT["Audit Trail &<br/>Discrepancy Scanner"]
        AI["Gemini Smart Capture<br/>& Executive Brief"]
    end

    subgraph Infra["☁️ Data & AI Layer"]
        direction TB
        DB[("MongoDB / Mongoose<br/>(Auto In-Memory Fallback)")]
        GEM["Google Gemini API<br/>(@google/genai)"]
    end

    Client -->|"Axios + Bearer JWT"| Security
    Security --> Modules
    LEDGER & BUDGET & AUDIT --> DB
    AUDIT & AI -->|"Server-Side Key Only"| GEM

    classDef client fill:#0F172A,stroke:#38BDF8,stroke-width:2px,color:#F8FAFC
    classDef sec fill:#1E1B4B,stroke:#818CF8,stroke-width:2px,color:#EEF2FF
    classDef mod fill:#064E3B,stroke:#10B981,stroke-width:2px,color:#ECFDF5
    classDef infra fill:#27272A,stroke:#F59E0B,stroke-width:2px,color:#FEF3C7

    class LP,WS,UI client
    class CORS,AUTH,ZOD sec
    class LEDGER,BUDGET,AUDIT,AI mod
    class DB,GEM infra
```

---

<a id="automated-ai-audit-flow"></a>
## 🔍 Automated AI Audit Flow

Ledger writes never wait on LLM latency. Every mutation commits immediately and schedules a debounced forensic audit pass in the background:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin / Analyst
    participant UI as React UI
    participant API as Express API
    participant Store as MongoDB / Store
    participant Gemini as Gemini Forensic Scanner

    Admin->>UI: Save or edit transaction
    UI->>API: POST / PATCH /api/v1/records
    API->>Store: Persist record + append audit log
    API-->>UI: 200 / 201 Immediate Response
    API-)Gemini: Queue debounced background scan
    Gemini->>Store: Read recent records, budgets & logs
    Gemini-->>Store: Upsert fingerprinted anomaly flags
    UI->>API: GET /api/v1/audit/anomalies
    API-->>UI: Render severity & discrepancy badges
    Admin->>UI: Acknowledge or dismiss finding
    UI->>API: PATCH /api/v1/audit/anomalies/:id
    API->>Store: Persist triage status + audit entry
```

---

<a id="role-based-access-control"></a>
## 🔐 Role-Based Access Control

```mermaid
flowchart TD
    REQ["Incoming API Request"] --> JWT{"Valid Bearer JWT?"}
    JWT -- No --> R401["401 Unauthorized"]
    JWT -- Yes --> ACT{"Account Status = active?"}
    ACT -- No --> R403A["403 Account Inactive"]
    ACT -- Yes --> ROLE{"Role Check"}

    ROLE -->|"viewer"| V["Dashboard · Insights · Budgets Read · AI Brief"]
    ROLE -->|"analyst"| AN["+ Records Read & CSV · Audit Log · Anomaly Scans & Triage"]
    ROLE -->|"admin"| AD["+ Records CRUD · Budgets CRUD · AI Smart Capture · User Management"]

    classDef gate fill:#1E293B,stroke:#94A3B8,color:#F8FAFC
    classDef err fill:#450A0A,stroke:#EF4444,color:#FEE2E2
    classDef vStyle fill:#0C4A6E,stroke:#38BDF8,color:#E0F2FE
    classDef anStyle fill:#312E81,stroke:#818CF8,color:#E0E7FF
    classDef adStyle fill:#064E3B,stroke:#10B981,color:#D1FAE5

    class REQ,JWT,ACT,ROLE gate
    class R401,R403A err
    class V vStyle
    class AN anStyle
    class AD adStyle
```

| Capability | `viewer` | `analyst` | `admin` |
| :--- | :---: | :---: | :---: |
| Dashboard KPIs, charts & trends | ✅ | ✅ | ✅ |
| Financial health insights & AI executive brief | ✅ | ✅ | ✅ |
| Budgets overview | ✅ | ✅ | ✅ / ✏️ |
| Financial records & formula-safe CSV export | ❌ | ✅ | ✅ / ✏️ |
| Audit log, anomaly scans & flag triage | ❌ | ✅ / ✏️ | ✅ / ✏️ |
| AI Smart Capture (receipt/text parser) | ❌ | ❌ | ✅ |
| Team user management | ❌ | ❌ | ✅ / ✏️ |

---

<a id="quick-start"></a>
## 🚀 Quick Start

> [!TIP]
> You can run FinDash locally in under a minute **without setting up MongoDB** — when `MONGODB_URI` is omitted, the backend boots with an automatic in-memory store that supports the exact same API and RBAC rules.

### 1. Clone and install

```bash
git clone <your-repo-url>
cd findash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

<details>
<summary><strong>📋 Click to view all environment variables</strong></summary>

<br />

| Variable | Required | Default / Behavior |
| :--- | :---: | :--- |
| `PORT` | No | `3000` |
| `MONGODB_URI` | No | Falls back to an in-memory data store if omitted or unreachable. |
| `JWT_SECRET` | Recommended | Auto-generated 32-byte secret per runtime if unset (use 16+ chars in production). |
| `JWT_EXPIRES_IN` | No | `1d` |
| `BCRYPT_SALT_ROUNDS` | No | `10` |
| `ADMIN_PASSCODE` | No | Optional passcode required during first-run admin bootstrap. |
| `GEMINI_API_KEY` | For AI features | Server-side API key used by `@google/genai` routes; never exposed to the browser. |
| `CORS_ORIGIN` | No | Auto-configured from `APP_URL`, `SHARED_APP_URL`, localhost, and same-origin headers. |

</details>

### 3. Build and start

```bash
# Production build + unified Express server on http://localhost:3000
npm run build
npm start
```

Or run in development mode:

```bash
# Builds frontend/dist if missing and starts the server
npm run dev

# Optional: run Vite HMR separately for frontend development
npm run dev --workspace=frontend
```

### 4. Seed demo users or bootstrap your admin account

- **With MongoDB:** run `npm run seed` to create demo accounts (`admin@findash.local`, `analyst@findash.local`, `viewer@findash.local` — password: `Password@123`).
- **Fresh workspace:** visit `/login` in your browser to create the first admin account via the one-time bootstrap flow.

---

<a id="api-reference"></a>
## 📡 API Reference

All endpoints are served under `/api/v1`.

<details>
<summary><strong>🔌 Click to expand full REST API endpoints</strong></summary>

<br />

| Group | Method & Route | Access |
| :--- | :--- | :--- |
| **Health** | `GET /api/v1/health` | Public |
| **Auth** | `GET /api/v1/auth/bootstrap-status` · `POST /api/v1/auth/bootstrap` · `POST /api/v1/auth/login` · `GET /api/v1/auth/me` | Public / Authenticated |
| **Users** | `GET /api/v1/users` · `POST /api/v1/users` · `GET /api/v1/users/:id` · `PATCH /api/v1/users/:id` | `admin` |
| **Records** | `GET /api/v1/records` · `GET /api/v1/records/export` · `GET /api/v1/records/:id` | `analyst`, `admin` |
| **Records (Write)** | `POST /api/v1/records` · `PATCH /api/v1/records/:id` · `DELETE /api/v1/records/:id` | `admin` |
| **Dashboard** | `GET /api/v1/dashboard/summary` · `category-totals` · `recent-activity` · `monthly-trends` | All roles |
| **Budgets** | `GET /api/v1/budgets` (All) · `POST /api/v1/budgets` · `DELETE /api/v1/budgets/:id` | All / `admin` |
| **Insights** | `GET /api/v1/insights/overview` | All roles |
| **Audit & Anomalies** | `GET /api/v1/audit` · `GET /api/v1/audit/anomalies` · `POST /api/v1/audit/scan` · `PATCH /api/v1/audit/anomalies/:id` | `analyst`, `admin` |
| **AI Workflows** | `POST /api/v1/ai/brief` (All) · `POST /api/v1/ai/parse-entry` (`admin`) | Role-scoped |

</details>

<details>
<summary><strong>🧪 Click to expand sample cURL requests</strong></summary>

```bash
# 1. Authenticate
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@findash.local","password":"Password@123"}'

# 2. Fetch financial health insights
curl http://localhost:3000/api/v1/insights/overview \
  -H "Authorization: Bearer <TOKEN>"

# 3. Trigger an on-demand Gemini anomaly audit scan
curl -X POST http://localhost:3000/api/v1/audit/scan \
  -H "Authorization: Bearer <TOKEN>"
```

</details>

---

## 📁 Project Structure

<details>
<summary><strong>🗂️ Click to inspect repository layout</strong></summary>

```text
findash/
├── docs/
│   └── banner.svg          # Custom README vector header
├── frontend/               # React 19 + Vite 8 + Tailwind CSS v4 SPA
│   └── src/
│       ├── api/            # Axios client & domain API modules
│       ├── components/     # Charts, layout shell, landing sections, audit badges
│       ├── context/        # AuthContext & ThemeContext (Light/Dark)
│       └── pages/          # Landing, Login, Dashboard, Records, Insights, AuditLog, Users
├── src/                    # Express 5 backend (serves API + frontend/dist)
│   ├── common/             # Auth, RBAC, Zod validation & error middleware
│   ├── config/             # Env schema, MongoDB/in-memory store, dynamic CORS
│   ├── modules/            # ai, audit, auth, budgets, dashboard, insights, records, users
│   └── routes/             # /api/v1 route composer
├── scripts/
│   └── seed.js             # MongoDB sample user & record seeder
└── tests/
    ├── app.test.js         # End-to-end API & RBAC integration suite
    ├── auditAnalysis.test.js # Anomaly detection & fingerprinting unit tests
    └── cors.test.js        # Dynamic origin & same-origin CORS policy tests
```

</details>

---

<a id="testing"></a>
## 🧪 Testing

```bash
npm test
```

Runs all 3 Jest + Supertest suites (`app.test.js`, `auditAnalysis.test.js`, `cors.test.js`) covering authentication, RBAC guards, budgets, CSV export, anomaly fingerprinting, and strict CORS validation.

---

## 🧭 Engineering Notes & Tradeoffs

- **Unified Single-Origin Deployment:** Express serves both `/api/v1/*` and the compiled Vite bundle (`frontend/dist`), eliminating unnecessary cross-origin complexity while still enforcing strict origin allowlisting (never wildcard `*`).
- **Server-Side AI Proxy:** All Gemini calls happen on the backend so `GEMINI_API_KEY` stays off the client. If no key is provided, AI routes return a clean `503` while ledger, budget, and reporting workflows keep working normally.
- **Deterministic Anomaly Fingerprinting:** Human triage states (`acknowledged` / `dismissed`) survive repeat automated scans instead of re-alerting on the same transaction.
- **Intentional Scope Limits:** Refresh token rotation and distributed rate limiting are left out of scope to keep local and Cloud Run deployment lightweight.
