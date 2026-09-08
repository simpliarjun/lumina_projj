# Luminia Sovereign OS

> **Air-Gapped, Local-First Intelligent Task Scheduler & Cognitive Productivity OS**  
> Engineered with Apple Human Interface Guidelines (HIG) aesthetics for macOS & iOS.

---

## Overview

**Luminia Sovereign OS** is a local-first, privacy-guaranteed desktop productivity operating system. It merges intelligent task orchestration with on-device neural processing to safeguard cognitive stamina, eliminate burnout, preserve professional boundaries, and manage freelance economics—without a single byte of telemetry leaving your hardware.

All inference engines (PyTorch Bi-LSTM, Differential Privacy RAG, Computer Vision Ergonomics, and Natural Language Heuristics) run 100% locally on-device.

---

## System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│               Luminia OS Client (React 19 + Vite + Apple HIG)          │
│   [Timeline]   [Inbox]   [AI Hub]   [Energy]   [Replan]   [Finance]    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP / REST
┌───────────────────────────────────▼────────────────────────────────────┐
│                    FastAPI Sovereign Gateway (Port 8000)               │
├───────────────────────────────────┬────────────────────────────────────┤
│ On-Device AI Intelligence Engines │ Core System Domain Services        │
│  • Bi-LSTM Fatigue Engine         │  • Task CRUD & Replan Engine       │
│  • KernelSHAP Attribution         │  • Energy Point (EP) Allocator     │
│  • DP-RAG Exponential Mechanism   │  • Finance & Retainer Tracker      │
│  • Socratic Scoping Agent         │  • OpenCV Ergonomics Monitor       │
│  • Tone Guard Boundary Shield     │  • Air-Gapped Preference Vault     │
├───────────────────────────────────┴────────────────────────────────────┤
│               SQLite Embedded Database (`backend/luminia.db`)          │
└────────────────────────────────────────────────────────────────────────┘
```

---

## Core Capabilities

1. **Circadian Timeline & Focus Scheduler**:
   - Dynamic schedule aligned to your biological chronotype (Morning Lark, Third Bird, Night Owl).
   - Energy Point (EP) budget caps to prevent daily cognitive overloading.
2. **Unstructured Inbox & Rapid Triage**:
   - Frictionless quick-capture for incoming demands with one-click scheduling.
3. **Bi-LSTM Fatigue Diagnostics**:
   - 2-Layer bidirectional LSTM predicting fatigue probability over rolling 14-day windows.
   - KernelSHAP telemetry attribution identifying key risk drivers (e.g. context switching, late-night screen time).
4. **Differentially Private RAG (DP-RAG)**:
   - On-device encrypted document store implementing Grislain's Exponential Noise Mechanism $(\epsilon, \delta)$ to answer queries over confidential NDAs and client specs with mathematical privacy guarantees.
5. **Socratic Project Scoping Agent**:
   - ALIGNAgent-inspired 3-stage scoping tool that interrogates ambiguous client briefs, surfaces scope creep risks, and decomposes deliverables directly into schedule-ready tasks.
6. **Tone Guard Boundary Shield**:
   - Evaluates incoming drafts for friction, boundary erosion, or passive aggression and synthesizes polite, constructive, and relationship-protecting alternatives.
7. **Financial & Retainer Health**:
   - Rolling revenue forecasting vs. sovereign baseline targets, retainer tracking, and invoice status.
8. **Apple Human Interface Guidelines (HIG) Design**:
   - Signature off-white (`#F5F5F7`) Light Mode and pure OLED (`#000000`/`#1C1C1E`) Dark Mode.
   - Persistent translucent bottom dock, squircle continuous curves, and strict 8pt grid typography.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.11+ / 3.14, FastAPI, Uvicorn, SQLite3, Pydantic v2 |
| **AI / ML** | PyTorch (Bi-LSTM), NumPy, SciPy, Scikit-learn, OpenCV Headless |
| **Frontend** | React 19, Vite 8, Lucide React, Apple HIG CSS System, Oxlint |
| **Testing** | Pytest, HTTPX, AnyIO, Live System Smoke Probes |
| **CI/CD** | GitHub Actions, Shell (`run_ci.sh`, `run_luminia.sh`) |

---

## Prerequisites

- **Python**: Version `3.11` or higher (Python `3.14` fully supported)
- **Node.js**: Version `18` or higher
- **Package Managers**: `pip` (Python) and `npm` (Node.js)

---

## Quickstart & Running Locally

### 1. One-Click Launcher
To automatically verify virtual environments, seed database schemas, build the frontend SPA, and launch the server:
```bash
./run_luminia.sh
```
Once launched, open:
- **Web App**: [http://localhost:8000](http://localhost:8000)
- **Interactive OpenAPI Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

### 2. Manual Step-by-Step Setup

#### Backend Setup
```bash
# Create and activate Python virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Initialize database schema and seeds
PYTHONPATH=. python backend/db.py

# Launch FastAPI server
PYTHONPATH=. python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

#### Frontend Setup (Development Mode)
```bash
cd frontend
npm install
npm run dev
```
The Vite development server will be available at `http://localhost:5173`.

---

## Automated CI/CD & Testing

Luminia OS includes a robust 5-stage automated validation pipeline that mirrors GitHub Actions locally:

```bash
./run_ci.sh
```

### Pipeline Stages:
1. **Python Bytecode & Syntax Validation**: Compiles all backend modules.
2. **Frontend Linter (`oxlint`)**: Verifies 104 static analysis rules with zero errors.
3. **Frontend Production Build (`vite build`)**: Compiles optimized bundle to `frontend/dist/`.
4. **Backend & AI Engine Pytest Suite**: Executes all 15 unit and AI integration tests.
5. **Live System Smoke Probes**: Probes 8 active runtime endpoints against a live uvicorn server.

---

## Repository Structure

```
Scheduler/
├── .github/
│   └── workflows/
│       └── ci.yml             # Automated GitHub Actions workflow
├── .editorconfig              # Multi-editor indentation and newline rules
├── .gitattributes             # Git line endings and binary handling
├── .gitignore                 # Comprehensive repository ignore rules
├── .env.example               # Environment variables template
├── LICENSE                    # MIT License
├── README.md                  # Top-level project documentation
├── CHANGELOG.md               # Version history and release notes
├── requirements.txt           # Python backend dependencies
├── run_luminia.sh             # Desktop launcher script
├── run_ci.sh                  # 5-stage automated CI test suite
│
├── docs/                      # Documentation & design assets
│   └── design_references/     # Original design mockup screenshots
│
├── backend/                   # Python FastAPI & AI Engine Layer
│   ├── ai/                    # Sovereign AI intelligence engines
│   │   ├── burnout_engine.py  # 2-Layer Bi-LSTM & KernelSHAP attribution
│   │   ├── dp_rag.py          # Differential privacy exponential mechanism
│   │   ├── ergonomics.py      # OpenCV posture & blink-rate analyzer
│   │   ├── socratic_agent.py  # 3-stage scoping & gap decomposition
│   │   ├── task_prioritizer.py# Multi-factor score calculator
│   │   └── tone_guard.py      # Friction detection & rewrite generator
│   ├── routes/                # FastAPI API route controllers
│   │   ├── burnout.py         # /api/burnout routes
│   │   ├── ergonomics.py      # /api/ergonomics routes
│   │   ├── finance.py         # /api/finance routes
│   │   ├── rag.py             # /api/rag routes
│   │   ├── settings.py        # /api/settings routes
│   │   ├── socratic.py        # /api/socratic routes
│   │   ├── tasks.py           # /api/tasks routes
│   │   └── tone.py            # /api/tone routes
│   ├── tests/                 # Comprehensive test suite
│   │   └── test_luminia.py    # 15 Pytest specifications
│   ├── db.py                  # SQLite schema definitions and seed data
│   └── main.py                # App entrypoint & static SPA mounting
│
└── frontend/                  # React 19 Single Page Application
    ├── public/
    │   └── favicon.svg        # Apple HIG SVG brand icon
    ├── src/
    │   ├── components/        # Reusable Apple HIG UI components
    │   │   ├── Dock.jsx       # Persistent floating dock
    │   │   ├── Header.jsx     # Translucent status header
    │   │   ├── SubtasksModal.jsx # Checklist modal
    │   │   └── TaskModal.jsx  # Task creation sheet
    │   ├── views/             # Domain views
    │   │   ├── AIHubView.jsx  # AI Suite view
    │   │   ├── FinanceView.jsx# Cashflow & client view
    │   │   ├── HealthView.jsx # Energy budget & ergonomics view
    │   │   ├── InboxView.jsx  # Task inbox view
    │   │   ├── ReplanView.jsx # Triage view
    │   │   ├── SettingsView.jsx# Preferences view
    │   │   └── TimelineView.jsx# Focus schedule view
    │   ├── App.css            # Base container rules
    │   ├── App.jsx            # Top-level state manager
    │   ├── index.css          # Design token foundation & utilities
    │   └── main.jsx           # Client DOM entrypoint
    ├── index.html             # HTML entrypoint
    ├── package.json           # Frontend package manifest
    ├── package-lock.json
    ├── vite.config.js         # Vite configuration
    └── .oxlintrc.json         # Oxlint rules
```

---

## API Surface Overview

| Route | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check and sovereign runtime status |
| `/api/tasks` | `GET`, `POST` | List and create scheduled or inbox tasks |
| `/api/tasks/{id}` | `PUT`, `DELETE` | Update task details, status, or remove task |
| `/api/tasks/{id}/toggle-subtask` | `POST` | Toggle completion of a subtask checklist item |
| `/api/tasks/prioritize-all` | `POST` | Compute multi-factor priority ranking scores |
| `/api/tasks/replan` | `POST` | Execute triage action (`inbox`, `tomorrow`, `done`, `delete`) |
| `/api/burnout/status` | `GET` | Bi-LSTM fatigue prediction, 14-day trend & KernelSHAP |
| `/api/rag/documents` | `GET`, `POST` | Encrypted document repository for DP-RAG |
| `/api/rag/query` | `POST` | Retrieve answers with $(\epsilon)$-exponential noise mechanism |
| `/api/socratic/decompose` | `POST` | Deconstruct client brief into milestones & identify gaps |
| `/api/socratic/inject-tasks` | `POST` | Inject decomposed milestones directly into timeline |
| `/api/tone/analyze` | `POST` | Detect tension signals and generate constructive rewrite |
| `/api/finance/overview` | `GET` | Rolling revenue forecast, client health & retainers |
| `/api/ergonomics/status` | `GET` | Real-time posture, blink rate, and fatigue metrics |
| `/api/settings` | `GET`, `PUT` | Chronotype, notifications, and differential privacy settings |

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
