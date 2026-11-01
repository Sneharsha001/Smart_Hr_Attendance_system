<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/FastAPI-0.110%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/MongoDB-6.0%2B-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-7.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License">
</p>

<h1 align="center">🏢 HR Smart Attendance System</h1>

<p align="center">
  <strong>A production-ready, full-stack HR attendance management system</strong><br>
  Built with <strong>FastAPI</strong> + <strong>MongoDB Atlas</strong> (backend) and <strong>React</strong> + <strong>TypeScript</strong> + <strong>Tailwind CSS</strong> (frontend)
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-api-documentation">API Docs</a> •
  <a href="#-screenshots">Screenshots</a> •
  <a href="#-deployment">Deployment</a> •
  <a href="#-contributing">Contributing</a> •
  <a href="#-license">License</a>
</p>

---

## ✨ Features

### 👥 Employee Management
| Feature | Description |
|---------|-------------|
| **Create Employees** | Full validation (EMP code format, email, shift times, departments) |
| **List & Search** | Paginated, filterable by department, searchable by name/code/email |
| **Shift Configuration** | Supports standard and overnight shifts (e.g., 22:00–06:00) |
| **Data Integrity** | Unique `emp_code` enforced at database level |

### ⏰ Attendance Tracking
| Feature | Description |
|---------|-------------|
| **Punch In/Out** | One-click modals with automatic IST date calculation |
| **Late Detection** | 10-minute grace period, floor minutes calculation (R2) |
| **Overtime Tracking** | 30-minute threshold, floor minutes (R3) |
| **Work Hours** | Half-up rounding to 2 decimals (R4) |
| **Half-Day Detection** | < 4.50 hours = half day (R5) |
| **Status Types** | PRESENT, WFH, ON_DUTY, ABSENT, LEAVE (R6) |

### 🔧 Attendance Regularization
- **Manual Corrections** — HR can fix any attendance record
- **Audit Trail** — Complete history: who, when, why, what changed
- **Concurrency Safe** — Optimistic locking prevents lost updates
- **Auto-Recompute** — Derived fields recalculated on every correction

### 📊 Analytics (MongoDB Aggregation Pipelines)
| Dashboard | Description |
|-----------|-------------|
| **Employee Monthly** | Working days, present days, leave, late count, overtime, attendance % |
| **Department Summary** | Headcount, present days, avg work hours, late/leave/on-duty counts |
| **Late Leaderboard** | Competition ranking (1,2,2,4), ties preserved at cutoff |
| **Department Trend** | Daily attendance rate + 7-day moving average (gap-filled) |

### 🛡️ System Health & Diagnostics
- **Health Endpoint** — `/health` returns 200 only if MongoDB responds
- **Explain Plans** — `/admin/explain/*` returns MongoDB executionStats with IXSCAN verification
- **Auto-Refresh** — Frontend polls health every 30 seconds

---

## 🛠 Tech Stack

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| **Python** | 3.11+ | Runtime |
| **FastAPI** | 0.110+ | Web framework |
| **Pydantic** | 2.6+ | Validation & serialization |
| **PyMongo** | 4.7+ | MongoDB driver |
| **Uvicorn** | 0.29+ | ASGI server |
| **MongoDB Atlas** | 6.0+ | Database (cloud) |

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.3 | UI framework |
| **TypeScript** | 5.5 | Type safety |
| **Vite** | 7.3 | Build tool & dev server |
| **Tailwind CSS** | 3.4 | Styling |
| **Lucide React** | 0.446 | Icons |

### Development Tools
| Tool | Purpose |
|------|---------|
| **ESLint** | Code linting |
| **TypeScript** | Static type checking |
| **PostCSS** | CSS processing |
| **python-dotenv** | Environment management |

---

## 🚀 Quick Start

### Prerequisites
- **Python** 3.11+
- **Node.js** 18+
- **MongoDB Atlas** account (free M0 tier works)
- **Git**

### 1. Clone & Setup

```bash
# Clone the repository
git clone https://github.com/your-username/hr-smart-attendance-system.git
cd hr-smart-attendance-system
```

### 2. Backend Setup

```bash
cd BACKEND

# Create virtual environment
python -m venv .venv

# Activate (Windows)
.venv\Scripts\activate
# Activate (Linux/macOS)
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure MongoDB Atlas
# Copy example and edit with your credentials
cp .env.example .env
# Edit .env with your MONGO_URI

# Load sample data (optional — drops & recreates collections)
python sample_seed.py

# Start development server
uvicorn app.main:app --reload --port 8000
```

**Backend URLs:**
- API: `http://127.0.0.1:8000`
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

### 3. Frontend Setup

```bash
cd FRONTEND

# Install dependencies
npm install

# Configure API base URL
cp .env.example .env
# Edit .env if needed (default: http://127.0.0.1:8000)

# Start development server
npm run dev
```

**Frontend URL:** `http://localhost:5173`

---

## 🔐 Environment Configuration

### Backend (`BACKEND/.env`)
```env
# MongoDB Atlas connection string
# Get from: Atlas → Clusters → Connect → Connect your application
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/

# Database name
MONGO_DB=attendance_db
```

### Frontend (`FRONTEND/.env`)
```env
# Backend API base URL
VITE_API_BASE=http://127.0.0.1:8000
```

> ⚠️ **Security:** Never commit `.env` files. Both `.gitignore` files exclude them. Use environment variables in production.

---

## 📚 API Documentation

### All 12 Endpoints (per `openapi.yaml`)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/health` | Readiness probe (MongoDB ping) | Public |
| `POST` | `/employees` | Create employee | Public |
| `GET` | `/employees` | List employees (filter, pagination) | Public |
| `POST` | `/attendance/punch-in` | Record punch-in | Public |
| `POST` | `/attendance/punch-out` | Record punch-out | Public |
| `GET` | `/attendance` | List attendance records | Public |
| `PATCH` | `/attendance/{emp_code}/{date}` | Regularize attendance | Public |
| `GET` | `/analytics/employees/{emp_code}/monthly` | Employee monthly summary | Public |
| `GET` | `/analytics/departments/summary` | Department monthly summary | Public |
| `GET` | `/analytics/leaderboard/late` | Late-comers leaderboard | Public |
| `GET` | `/analytics/departments/{dept}/trend` | Department daily trend | Public |
| `GET` | `/admin/explain/{endpoint}` | MongoDB explain plan | Public |

**Full Contract:** [`BACKEND/openapi.yaml`](BACKEND/openapi.yaml)

### Example Requests

```bash
# Create employee
curl -X POST http://127.0.0.1:8000/employees \
  -H "Content-Type: application/json" \
  -d '{
    "emp_code": "EMP1001",
    "name": "John Doe",
    "email": "john@company.com",
    "department": "Engineering",
    "shift_start": "09:30",
    "shift_end": "18:30",
    "joined_on": "2026-01-15"
  }'

# Punch in
curl -X POST http://127.0.0.1:8000/attendance/punch-in \
  -H "Content-Type: application/json" \
  -d '{"emp_code": "EMP1001", "status": "PRESENT"}'

# Punch out
curl -X POST http://127.0.0.1:8000/attendance/punch-out \
  -H "Content-Type: application/json" \
  -d '{"emp_code": "EMP1001"}'

# Employee monthly analytics
curl "http://127.0.0.1:8000/analytics/employees/EMP1001/monthly?month=2026-07"
```

---

## 📸 Screenshots

> **Add screenshots here** — Replace the placeholder paths with actual images in a `docs/screenshots/` folder.

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)
*Executive overview with KPIs, attendance trend, late arrivals, and recent activity*

### Employee Management
![Employees](docs/screenshots/employees.png)
*Employee directory with search, filters, pagination, and add modal*

### Attendance
![Attendance](docs/screenshots/attendance.png)
*Attendance records with punch in/out modals and regularization drawer*

### Analytics
![Analytics](docs/screenshots/analytics.png)
*Four tabs: Employee Monthly, Department Summary, Late Leaderboard, Department Trend*

### Settings
![Settings](docs/screenshots/settings.png)
*Appearance preferences and API health monitor*

### Admin Diagnostics
![Admin](docs/screenshots/admin.png)
*MongoDB explain plans for all analytics endpoints*

---

## 🛡️ Business Rules (R1–R10)

All rules enforced by **backend only** — frontend displays computed values, never recalculates.

| Rule | Description | Implementation |
|------|-------------|----------------|
| **R1** | IST timezone (UTC+05:30); overnight shifts use shift-start date | `attendance_date()` helper |
| **R2** | Late = floor(minutes since shift_start) if >10 min grace | `compute_late_minutes()` |
| **R3** | Overtime = floor(minutes after shift_end) if ≥30 min | `compute_overtime_minutes()` |
| **R4** | Work hours = (punch_out - punch_in) / 3600, half-up 2dp | `Decimal.quantize(ROUND_HALF_UP)` |
| **R5** | Half day if rounded work_hours < 4.50 | `compute_half_day()` |
| **R6** | PRESENT/WFH/ON_DUTY count as present | Status validation in all endpoints |
| **R7** | Working days Mon-Fri; joined_on bounds | `is_working_day()`, month bounds from joined_on |
| **R8** | Half-up rounding (2dp general, 4dp rates) | `round_half_up_2()`, `round_half_up_4()` |
| **R9** | Headcount includes employees with zero logs | Department summary starts from `employees` collection |
| **R10** | Page starts at 1, page_size max 100 | Query param validation + `(page-1)*page_size` |

---

## 🏗 Architecture

```
hr-smart-attendance-system/
├── BACKEND/                          # FastAPI + MongoDB Atlas
│   ├── app/main.py                  # Complete application (single file)
│   │   ├── 12 REST endpoints
│   │   ├── Pydantic models
│   │   ├── Business logic (R1-R10)
│   │   ├── MongoDB aggregations
│   │   ├── Explain endpoint
│   │   └── CORS middleware
│   ├── requirements.txt
│   ├── openapi.yaml                 # Authoritative API contract
│   ├── DATA_MODEL.md                # MongoDB storage model
│   ├── sample_seed.py
│   ├── sample_data/
│   └── .env                         # NOT committed
│
├── FRONTEND/                         # React + TypeScript + Vite
│   ├── src/
│   │   ├── components/              # UI, charts, KpiCard, AppShell
│   │   ├── lib/                     # API client, types, hooks, utils
│   │   ├── pages/                   # 6 page components
│   │   └── ...
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── .env                         # NOT committed
│
├── INTEGRATION_AUDIT.md
├── INTEGRATION_PROGRESS.md
├── INTEGRATION_REPORT.md
├── README.md
└── .gitignore
```

### Data Flow
```
┌─────────────┐     HTTP/JSON      ┌─────────────┐     PyMongo      ┌──────────────┐
│   Browser   │ ◄────────────────► │  FastAPI    │ ◄──────────────► │ MongoDB Atlas│
│  (React)    │   CORS enabled     │  (port 8000)│                  │              │
└─────────────┘                    └─────────────┘                  └──────────────┘
```

---

## 🔧 Development

### Backend Commands
```bash
cd BACKEND

# Activate venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # Linux/macOS

# Development server with hot reload
uvicorn app.main:app --reload --port 8000

# Load sample data
python sample_seed.py

# Run test suite (from BACKEND/README.md)
python -c "
import requests
tests = [
    ('GET', '/health', 200),
    ('GET', '/employees', 200),
    # ... all 12 endpoints
]
for m, p, exp in tests:
    r = requests.request(m, f'http://127.0.0.1:8000{p}')
    print('PASS' if r.status_code == exp else f'FAIL: {m} {p} ({r.status_code})')
"
```

### Frontend Commands
```bash
cd FRONTEND

npm run dev          # Development server (http://localhost:5173)
npm run build        # Production build → dist/
npm run lint         # ESLint
npm run typecheck    # TypeScript check (tsc --noEmit)
npm run preview      # Preview production build
```

---

## 📦 Deployment

### Backend (Production)

```bash
# Using gunicorn with Uvicorn workers
cd BACKEND
gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.main:app \
  --bind 0.0.0.0:8000 \
  --access-logfile - \
  --error-logfile -
```

**Environment Variables (Production):**
```bash
export MONGO_URI="mongodb+srv://..."
export MONGO_DB="attendance_db"
# Set CORS origins to your production frontend domain only
```

**Recommended:**
- Enable HTTPS (reverse proxy with nginx + Certbot)
- Rate limiting (nginx or FastAPI middleware)
- Authentication (JWT/OAuth2 — not included in this assignment)
- Secure `/admin/explain/*` with admin auth
- MongoDB Atlas: M10+ cluster, backups, monitoring, IP whitelist

### Frontend (Production)

```bash
cd FRONTEND
npm run build
# Output: dist/ (254 kB JS → 75 kB gzipped, 28 kB CSS → 7 kB gzipped)
```

**Deploy `dist/` to:**
- **Vercel** / **Netlify** / **Cloudflare Pages** (static hosting)
- **nginx** / **Apache** (traditional web server)
- **AWS S3 + CloudFront** / **Azure Static Web Apps**

**Production Environment:**
```env
VITE_API_BASE=https://your-api-domain.com
```

---

## 🧪 Testing

### Backend
```bash
cd BACKEND
python -c "
import requests
endpoints = [
    ('GET', '/health', 200),
    ('GET', '/employees', 200),
    ('GET', '/attendance', 200),
    ('GET', '/analytics/employees/EMP0001/monthly?month=2026-07', 200),
    ('GET', '/analytics/departments/summary?month=2026-07', 200),
    ('GET', '/analytics/leaderboard/late?month=2026-07', 200),
    ('GET', '/analytics/departments/Engineering/trend?from=2026-07-01&to=2026-07-10', 200),
    ('GET', '/admin/explain/attendance_list?emp_code=EMP0001', 200),
    ('GET', '/admin/explain/employee_monthly?emp_code=EMP0001&month=2026-07', 200),
    ('GET', '/admin/explain/department_summary?month=2026-07', 200),
    ('GET', '/admin/explain/late_leaderboard?month=2026-07', 200),
    ('GET', '/admin/explain/department_trend?department=Engineering&from=2026-07-01&to=2026-07-10', 200),
]
for m, p, exp in endpoints:
    r = requests.request(m, f'http://127.0.0.1:8000{p}')
    status = '✅ PASS' if r.status_code == exp else f'❌ FAIL ({r.status_code})'
    print(f'{status}: {m} {p}')
"
```

### Frontend
```bash
cd FRONTEND
npm run typecheck   # TypeScript compilation check
npm run lint        # ESLint
npm run build       # Production build verification
```

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Guidelines
- Follow existing code style (run `npm run lint` and `npm run typecheck`)
- Add tests for new features
- Update documentation as needed
- Keep commits atomic and messages clear
- Respect the existing architecture (single-file backend, component-based frontend)

### Code Style
- **Backend:** PEP 8, type hints on all functions, Pydantic models for validation
- **Frontend:** ESLint + Prettier config, strict TypeScript, functional components with hooks

---

## 📋 Project Structure Details

### Backend (`BACKEND/app/main.py`)
- **Lines:** ~1,450
- **Architecture:** Single-file, all endpoints + models + helpers
- **Indexes:** 9 created at startup (4 employee, 5 attendance)
- **Concurrency:** DB-level unique indexes + optimistic locking

### Frontend (`FRONTEND/src/`)
| Directory | Purpose |
|-----------|---------|
| `components/` | Reusable UI (Button, Card, Modal, charts, etc.) |
| `lib/api.ts` | API client with response transformers |
| `lib/types.ts` | TypeScript interfaces (match OpenAPI) |
| `lib/hooks.ts` | Custom hooks (`useAllEmployees`, `useDepartments`) |
| `lib/format.ts` | IST-aware formatting utilities |
| `lib/prefs.tsx` | Theme/density/time preferences context |
| `lib/router.tsx` | Hash-based router |
| `pages/` | 6 page components (Dashboard, Employees, Attendance, Analytics, Settings, Admin) |

---

## 🔒 Security Considerations

| Aspect | Current State | Production Recommendation |
|--------|---------------|---------------------------|
| **Authentication** | None (assignment spec) | Add JWT/OAuth2 |
| **Authorization** | None | Role-based access (HR, Admin, Employee) |
| **CORS** | Dev origins only | Restrict to production domain |
| **Admin Endpoints** | Public | Protect with admin auth |
| **Rate Limiting** | None | Add middleware |
| **HTTPS** | Dev only | Enforce in production |
| **Secrets** | `.env` (gitignored) | Use secret manager / env vars |

---

## 📄 License

```
MIT License

Copyright (c) 2026 Leela Sai Lokesh Yekollu

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 🙏 Acknowledgments

- **HROne Engineering** — For the assignment specification and evaluation
- **FastAPI** — Excellent async Python web framework
- **MongoDB Atlas** — Managed database service
- **React + Vite + Tailwind** — Modern frontend stack
- **Lucide React** — Beautiful, consistent icons
- **OpenCode** — Backend development environment
- **Bolt AI** — Frontend development environment

---

## 📞 Support & Contact

- **Issues:** [GitHub Issues](https://github.com/your-username/hr-smart-attendance-system/issues)
- **Discussions:** [GitHub Discussions](https://github.com/your-username/hr-smart-attendance-system/discussions)
- **Email:** your-email@example.com

---

## 📈 Project Status

| Metric | Status |
|--------|--------|
| **Backend API** | ✅ 12/12 endpoints implemented & tested |
| **Frontend** | ✅ 6/6 pages connected & functional |
| **Database** | ✅ MongoDB Atlas connected, indexes created |
| **Integration** | ✅ Full-stack CORS-enabled communication |
| **Build** | ✅ Production builds pass (backend + frontend) |
| **Type Safety** | ✅ TypeScript strict mode, no `any` |
| **Linting** | ✅ ESLint clean |

---

<p align="center">
  <strong>Built with ❤️ for the HROne Engineering Assignment</strong>
</p>

<p align="center">
  <a href="#top">⬆ Back to Top</a>
</p>