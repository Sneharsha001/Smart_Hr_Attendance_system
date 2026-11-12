  <p align="center">
  <img src="https://img.shields.io/badge/Python-3.11%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/FastAPI-0.110%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-7.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
</p>

<h1 align="center">🏢 Smart HR Attendance System</h1>

<p align="center">
  A full-stack HR attendance management system built with <strong>FastAPI + MongoDB Atlas</strong> (backend) and <strong>React + TypeScript + Tailwind CSS</strong> (frontend).
</p>

--------------------------------------------------------------------------------------

## Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Data Model](#-data-model)
- [API Reference](#-api-reference)
- [Business Rules](#-business-rules)
- [Local Development](#-local-development)
- [Deployment on Render](#-deployment-on-render)
- [Environment Variables](#-environment-variables)
- [Database Indexes](#-database-indexes)
- [Contributing](#-contributing)

---
______________________________________________________________________
## ✨ Features

| Area | Details |
|---|---|
| **Employee Management** | Create employees with full validation (EMP code format, email, shift times, departments). Paginated & filterable list. |
| **Attendance Tracking** | Punch In / Punch Out with automatic IST date detection, overnight shift support, late detection (10-min grace), overtime (30-min threshold), half-day flag. |
| **Attendance Regularization** | HR can manually correct any record; full audit trail (who, when, why, what changed); optimistic locking. |
| **Analytics** | Employee monthly summary, department summary, late leaderboard with standard competition ranking, department attendance trend with 7-day moving average. |
| **Diagnostics** | `/health` readiness probe; `/admin/explain/*` returns MongoDB execution stats + IXSCAN verification. |
| **Frontend** | 6-page React SPA: Dashboard, Employees, Attendance, Analytics, Settings, Admin Diagnostics. Runs in mock mode when no API URL is set. |

---

## 🛠 Tech Stack

### Backend
| Technology | Version | Purpose |
|---|---|---|
| Python | 3.11+ | Runtime |
| FastAPI | 0.110+ | Web framework |
| Pydantic | 2.6+ | Validation & serialization |
| PyMongo | 4.7+ | MongoDB driver |
| Uvicorn | 0.29+ | ASGI server |
| MongoDB Atlas | 6.0+ | Cloud database |
| email-validator | 2.0+ | Email field validation |

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 18.3 | UI framework |
| TypeScript | 5.5 | Type safety |
| Vite | 7.3 | Build tool & dev server |
| Tailwind CSS | 3.4 | Styling |
| Lucide React | 0.446 | Icons |

---

## 📁 Project Structure

```text
SMART HR ATTENDANCE SYSTEM/
├── BACKEND/
│   ├── app/
│   │   ├── __init__.py
│   │   └── main.py            # All 12 endpoints, models, helpers (~1460 lines)
│   ├── sample_data/
│   │   ├── employees.json     # Sample employee documents
│   │   └── attendance_logs.json
│   ├── sample_seed.py         # Seed sample data into MongoDB
│   ├── requirements.txt       # Python dependencies
│   ├── openapi.yaml           # Full OpenAPI 3.0 contract
│   ├── .env.example           # Environment variable template
│   └── .gitignore
├── FRONTEND/
│   ├── src/
│   │   ├── components/        # AppShell, charts, UI primitives
│   │   ├── pages/             # Dashboard, Employees, Attendance, Analytics, Settings, Admin
│   │   ├── lib/               # api.ts, types.ts, hooks, router, toasts, prefs
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── .env.example
│   └── .gitignore
├── render.yaml                # Render deployment blueprint
├── .gitignore
└── README.md
```

---

## 🗄 Data Model

The system uses two MongoDB collections.

### `employees`

| Field | Type | Notes |
|---|---|---|
| `emp_code` | string | Unique business identifier (e.g. `EMP0001`). Not MongoDB `_id`. |
| `name` | string | Full name |
| `email` | string | Unique email address |
| `department` | string | Case-sensitive department name |
| `shift_start` | `"HH:MM"` | IST start of shift |
| `shift_end` | `"HH:MM"` | IST end. If `shift_end <= shift_start`, shift is overnight. |
| `joined_on` | `"YYYY-MM-DD"` | First day of employment |
| `created_at` | BSON date | Set by API on creation |

### `attendance_logs`

One document per `(emp_code, date)` pair.

| Field | Type | Notes |
|---|---|---|
| `emp_code` | string | References `employees.emp_code` |
| `date` | `"YYYY-MM-DD"` | IST calendar date of attendance (see R1 for overnight shifts) |
| `status` | string | `PRESENT`, `WFH`, `ON_DUTY`, `ABSENT`, or `LEAVE` |
| `punch_in` | BSON date / null | UTC instant; null for ABSENT/LEAVE |
| `punch_out` | BSON date / null | Null until punched out |
| `work_hours` | double / null | Computed at punch-out (R4) |
| `late_minutes` | int | Computed at punch-in (R2). Default 0. |
| `overtime_minutes` | int | Computed at punch-out (R3). Default 0. |
| `half_day` | bool | Computed at punch-out (R5). Default false. |
| `history` | array | Audit trail — one entry per manual correction |

> **Timestamps in the API** — all instants (punch_in, punch_out, created_at, history timestamps) are returned and accepted as **integer epoch milliseconds**.

---

## 📡 API Reference

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Readiness probe — 200 if MongoDB is reachable, 503 otherwise |
| `POST` | `/employees` | Create employee |
| `GET` | `/employees` | List employees (paginated, filterable by department) |
| `POST` | `/attendance/punch-in` | Punch in (creates attendance record) |
| `POST` | `/attendance/punch-out` | Punch out |
| `GET` | `/attendance` | List attendance records (filterable by emp_code, date range, status) |
| `PATCH` | `/attendance/{emp_code}/{date}` | Regularize (manually correct) a record |
| `GET` | `/analytics/employees/{emp_code}/monthly` | Employee monthly summary |
| `GET` | `/analytics/departments/summary` | Department summary for a month |
| `GET` | `/analytics/leaderboard/late` | Late leaderboard (competition ranking) |
| `GET` | `/analytics/departments/{department}/trend` | Department attendance trend + 7-day moving avg |
| `GET` | `/admin/explain/{endpoint}` | MongoDB explain plan for a given endpoint's query |

Full schema details are in [`BACKEND/openapi.yaml`](BACKEND/openapi.yaml).

---

## 📋 Business Rules

| Rule | Description |
|---|---|
| **R1 — Time zone & attendance date** | All shift times and dates are IST (UTC+05:30). For overnight shifts (`shift_end <= shift_start`), a punch-in before shift_end belongs to the previous day's shift. Timestamps are truncated to whole seconds before any calculation. |
| **R2 — Late minutes** | Grace period is 10 minutes. An employee is late only if punch-in is **strictly more than** 10:00 after shift_start. `late_minutes` = floor of minutes elapsed since shift_start (not since end of grace period). |
| **R3 — Overtime** | `overtime_minutes` = floor minutes between shift_end and punch_out, only when that difference ≥ 30 minutes; otherwise 0. |
| **R4 — Work hours** | `(punch_out − punch_in)` in seconds ÷ 3600, rounded to 2 decimal places **half-up** (not banker's rounding). Null until punch-out. |
| **R5 — Half day** | After punch-out, `half_day = true` when the rounded `work_hours < 4.50`. |
| **R6 — Presence** | `PRESENT`, `WFH`, `ON_DUTY` count as present. `ABSENT` and `LEAVE` do not. |
| **R7 — Working days** | Mon–Fri only; no holiday calendar. For employees who joined mid-month, working days are counted from `joined_on`. Weekend records still count toward late/overtime totals. |
| **R8 — Rounding** | Reported rates and percentages are rounded to 4 decimal places half-up; other numbers to 2 decimal places half-up. |
| **R9 — Headcount** | Employees whose `joined_on` is on or before the end of the reporting period, regardless of whether they have attendance logs. |
| **R10 — Pagination** | `page` starts at 1. `page_size` maximum is 100 (default 20). `total` always reflects the applied filters. |

---

## 💻 Local Development

### Prerequisites
- Python 3.11+
- Node.js 18+
- A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) free cluster (M0)

### Backend

```bash
cd BACKEND

# Create and activate virtual environment
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Copy and fill in credentials
copy .env.example .env        # Windows
# cp .env.example .env        # macOS/Linux

# Start the API (auto-reloads on save)
uvicorn app.main:app --reload --port 8000
```

API docs available at: `http://127.0.0.1:8000/docs`

#### Seed Sample Data (optional)

```bash
cd BACKEND
python sample_seed.py
```

### Frontend

```bash
cd FRONTEND

# Install dependencies
npm install

# Copy and fill in API URL
copy .env.example .env        # Windows
# cp .env.example .env        # macOS/Linux

# Start dev server
npm run dev
```

Frontend available at: `http://localhost:5173`

> **Mock mode** — If `VITE_API_BASE` is empty or not set, the frontend runs entirely on realistic generated mock data. No backend required for UI development.

### Verify the Backend

```bash
cd BACKEND
python -c "
import requests
endpoints = [
    ('GET', '/health', 200),
    ('GET', '/employees', 200),
    ('GET', '/attendance', 200),
]
for m, p, exp in endpoints:
    r = requests.request(m, f'http://127.0.0.1:8000{p}')
    print(('✅' if r.status_code == exp else '❌'), m, p, r.status_code)
"
```

---

## 🚀 Deployment on Render

This repo includes a [`render.yaml`](render.yaml) blueprint that deploys both services in one click.

### Prerequisites (before deploying)
1. Push your latest code to GitHub.
2. In **MongoDB Atlas → Network Access**, add `0.0.0.0/0` (allow from anywhere) so Render's servers can connect.

### Option A — Blueprint (recommended)

1. Go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint**
2. Select your repository
3. Render detects `render.yaml` and configures both services automatically
4. When prompted, enter your `MONGO_URI`
5. After the backend deploys, copy its URL (e.g. `https://smart-hr-backend.onrender.com`) and set it as `VITE_API_BASE` on the frontend service

### Option B — Manual Setup

#### Backend (Web Service)
| Setting | Value |
|---|---|
| **Root Directory** | `BACKEND` |
| **Runtime** | Python 3 |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| **Health Check Path** | `/health` |
| **Env: MONGO_URI** | `mongodb+srv://...` |
| **Env: MONGO_DB** | `attendance_db` |
| **Env: PYTHON_VERSION** | `3.11.9` |

#### Frontend (Static Site)
| Setting | Value |
|---|---|
| **Root Directory** | `FRONTEND` |
| **Build Command** | `npm install && npm run build` |
| **Publish Directory** | `dist` |
| **Env: VITE_API_BASE** | `https://your-backend.onrender.com` |
| **Rewrite rule** | `/* → /index.html` |

### Post-Deployment Check

```
GET https://your-backend.onrender.com/health
→ {"status": "ok"}
```

---

## 🔑 Environment Variables

### Backend (`BACKEND/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | ✅ Yes | — | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `MONGO_DB` | No | `attendance_db` | Database name |
| `ALLOWED_ORIGINS` | No | — | Comma-separated extra CORS origins (Render URLs auto-allowed) |

### Frontend (`FRONTEND/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE` | No | Backend base URL (e.g. `https://smart-hr-backend.onrender.com`). If empty, runs in **mock mode**. |

---

## 🗂 Database Indexes

Created automatically at startup in `create_indexes()`:

| Collection | Index | Type | Purpose |
|---|---|---|---|
| `employees` | `emp_code` | Unique | Enforce uniqueness; all employee lookups |
| `employees` | `(department, emp_code)` | Compound | Department-filtered list with ordering |
| `employees` | `(department, joined_on)` | Compound | Headcount queries in department summary |
| `attendance_logs` | `(emp_code, date)` | Unique | One record per employee per day; punch-in/out |
| `attendance_logs` | `(date DESC, emp_code ASC)` | Compound | Attendance list sort order |
| `attendance_logs` | `(emp_code, date, status)` | Compound | Filtered queries and analytics pipelines |

---

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/your-feature`
3. **Commit** your changes: `git commit -m 'feat: add your feature'`
4. **Push** to the branch: `git push origin feature/your-feature`
5. **Open** a Pull Request

### Code Style
- **Backend:** PEP 8, type hints on all functions, Pydantic models for all request/response bodies
- **Frontend:** ESLint + strict TypeScript, functional components with hooks only

### Before Submitting
```bash
# Backend
cd BACKEND
pip install -r requirements.txt

# Frontend
cd FRONTEND
npm run typecheck   # Zero TypeScript errors
npm run lint        # Zero ESLint errors
npm run build       # Production build must succeed
```

---

## 📄 License

MIT — see [LICENSE](LICENSE) for details.
