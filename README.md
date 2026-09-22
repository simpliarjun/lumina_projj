# Luminia Sovereign OS 🌟

> **Air-Gapped, Local-First Cognitive Productivity Operating System & Intelligent Task Orchestrator**  
> Engineered with Apple Human Interface Guidelines (HIG) aesthetics and enterprise-grade security for macOS, iOS, and modern web environments.  
> *Zero telemetry egress. 100% on-device neural inference. Cryptographic privacy & integrity by design.*

[![CI/CD Pipeline](https://img.shields.io/badge/CI%2FCD-Passing%20(77%20Tests)-34C759?style=flat-square&logo=githubactions)](run_ci.sh)
[![Architecture](https://img.shields.io/badge/Architecture-Local--First%20%7C%20Air--Gapped-007AFF?style=flat-square)](backend/)
[![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.14-FF9500?style=flat-square&logo=python)](backend/)
[![React](https://img.shields.io/badge/Frontend-React%2019%20%7C%20Vite%208-5856D6?style=flat-square&logo=react)](frontend/)
[![Neural Core](https://img.shields.io/badge/Neural%20Core-PyTorch%20Bi--LSTM-EE4C2C?style=flat-square&logo=pytorch)](backend/ai/burnout_engine.py)
[![Privacy](https://img.shields.io/badge/Privacy-(%CE%B5%2C%20%CE%B4)--DP%20RAG-AF52DE?style=flat-square)](backend/ai/dp_rag.py)
[![Security](https://img.shields.io/badge/Cryptography-Argon2%20%7C%20AES--256--GCM%20%7C%20HMAC-30D158?style=flat-square)](backend/core/security.py)
[![WAF](https://img.shields.io/badge/Defense-In--Depth%20WAF%20Gateway-FF3B30?style=flat-square)](backend/core/waf.py)
[![License](https://img.shields.io/badge/License-MIT-gray?style=flat-square)](LICENSE)

---

## Quick Navigation

- [1. Executive Summary](#1-executive-summary)
- [2. Dual-Audience Guide: AI Agents & Humans](#2-dual-audience-guide-ai-agents--humans)
  - [2.1 For Autonomous AI Coding Agents & LLMs](#21-for-autonomous-ai-coding-agents--llms)
  - [2.2 For Human Engineers, Designers & Users](#22-for-human-engineers-designers--users)
- [3. System Architecture & Component Topology](#3-system-architecture--component-topology)
- [4. Core Functional Modules](#4-core-functional-modules)
  - [4.1 Circadian Timeline & Energy Points (EP) Scheduler](#41-circadian-timeline--energy-points-ep-scheduler)
  - [4.2 Rapid Inbox, Triage & Dynamic Replan Engine](#42-rapid-inbox-triage--dynamic-replan-engine)
  - [4.3 Bi-LSTM Cognitive Capacity & Fatigue Diagnostics](#43-bi-lstm-cognitive-capacity--fatigue-diagnostics)
  - [4.4 Differentially Private RAG (DP-RAG) Vault](#44-differentially-private-rag-dp-rag-vault)
  - [4.5 Socratic Project Scoping & Milestone Decomposition](#45-socratic-project-scoping--milestone-decomposition)
  - [4.6 Tone Guard Boundary Shield](#46-tone-guard-boundary-shield)
  - [4.7 Computer Vision Ergonomics & Ocular Monitor](#47-computer-vision-ergonomics--ocular-monitor)
  - [4.8 Freelance Economics, Cashflow & KPI Engine](#48-freelance-economics-cashflow--kpi-engine)
  - [4.9 Performance Marketing Intelligence Hub](#49-performance-marketing-intelligence-hub)
  - [4.10 Social Media Analytics Cockpit](#410-social-media-analytics-cockpit)
  - [4.11 Privacy & Cryptographic Vault](#411-privacy--cryptographic-vault)
  - [4.12 Admin Command Center & RBAC](#412-admin-command-center--rbac)
  - [4.13 Web Application Firewall (WAF) & Ingress Protection](#413-web-application-firewall-waf--ingress-protection)
  - [4.14 Cryptographic Core: Argon2, AES-GCM, HMAC & Audit Chaining](#414-cryptographic-core-argon2-aes-gcm-hmac--audit-chaining)
- [5. Apple Human Interface Guidelines (HIG) Design System](#5-apple-human-interface-guidelines-hig-design-system)
- [6. Data Tier & SQLite Database Schema](#6-data-tier--sqlite-database-schema)
- [7. Complete REST & WebSocket API Specification](#7-complete-rest--websocket-api-specification)
- [8. Repository Tree & Directory Map](#8-repository-tree--directory-map)
- [9. Getting Started & Installation](#9-getting-started--installation)
- [10. Testing, Verification & CI/CD Pipeline](#10-testing-verification--cicd-pipeline)
- [11. Security, Threat Model & Cryptographic Invariants](#11-security-threat-model--cryptographic-invariants)
- [12. Contributing Guidelines & Development Conventions](#12-contributing-guidelines--development-conventions)
- [13. License & Scientific Foundations](#13-license--scientific-foundations)

---

## 1. Executive Summary

**Luminia Sovereign OS** is an air-gapped, privacy-guaranteed desktop operating system and progressive web application built specifically for the independent workforce, high-output technical freelancers, and knowledge workers.

Modern productivity software frequently compromises user autonomy: confidential client deliverables are fed to remote cloud models, behavioral telemetry is extracted for corporate surveillance, and scheduling systems treat human cognitive endurance as an infinite resource.

Luminia solves this by marrying **intelligent task orchestration** with **100% on-device neural processing and enterprise-grade cryptographic guarantees**:
- **Zero Cloud Leakage**: All inference engines (Bi-LSTM neural networks, Differential Privacy vector embeddings, Socratic heuristic decomposition, computer vision postural monitors) execute locally on the user's silicon.
- **Cognitive Capacity Management**: Replaces toxic hustle scheduling with **Computational Productive Laziness (CPL)** and biological chronotype pacing. Daily cognitive expenditure is bounded by an **Energy Point (EP)** ceiling.
- **Enterprise-Grade Security Core**: Dual-token JWT authentication with Refresh Token Rotation (RTR), family-based reuse invalidation, Argon2id key derivation, AES-256-GCM field encryption, HMAC-SHA256 data tamper verification, and hash-chained audit trails.
- **Multi-Vector Web Application Firewall (WAF)**: Active gateway defense implementing sliding-window rate limiting, brute force lockout with exponential backoff, payload inspection (SQLi, XSS, path traversal), and request size bounds.
- **Cross-Platform Social Analytics Cockpit**: Normalized ingestion of YouTube, Instagram, and X/Twitter engagement indicators with circular SVG metric rings, canvas sparklines, and air-gapped CSV/JSON support.
- **Cupertino-Grade Aesthetics**: Meticulously designed around Apple's Human Interface Guidelines (HIG), featuring pure OLED dark surfaces, warm translucent glassmorphism, mathematical 8pt spatial rhythm, and responsive ambient biometrics.

---

## 2. Dual-Audience Guide: AI Agents & Humans

To facilitate seamless collaboration between human software architects and autonomous agentic coding assistants (such as Antigravity, Claude, or GPT-based agents), this repository maintains rigorous operational standards documented below.

### 2.1 For Autonomous AI Coding Agents & LLMs

When analyzing, modifying, or extending this repository, AI agents must abide by the following foundational rules:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        AI AGENT OPERATIONAL RULES                      │
├────────────────────────────────────────────────────────────────────────┤
│ 1. LOCAL-FIRST INVARIANT: Never introduce remote telemetry, external   │
│    analytics, third-party cloud SDKs, or un-sanitized network egress.  │
│ 2. DETERMINISTIC AI FALLBACKS: Local inference (PyTorch, NumPy, Haar)  │
│    must remain self-contained without mandatory GPU/CUDA dependencies. │
│ 3. DATABASE CONTEXT MANAGEMENT: Always use `get_db_context()` context  │
│    manager from `backend/db.py` to ensure atomic commits & WAL locks.  │
│ 4. NON-BLOCKING AUDIT LOGGING: When calling `log_security_event()`     │
│    inside an active `with get_db_context() as conn:` block, always     │
│    pass `conn=conn` to prevent SQLite connection re-entry deadlocks.   │
│ 5. AUTHENTICATION & RBAC GATING: New routes must declare dependencies: │
│    - Standard user routes: `dependencies=[Depends(get_current_user)]`  │
│    - Admin-only routes: `dependencies=[Depends(require_admin)]`        │
│ 6. STRICT SCHEMA VALIDATION: All new routes must declare Pydantic v2   │
│    models with regex/boundary validators for incoming payloads.        │
│ 7. ACCESSIBILITY & DESIGN TOKENS: In React components, use CSS custom  │
│    variables from `index.css` (e.g. `var(--space-4)`, `var(--radius-md)│
│    instead of ad-hoc magic numbers (e.g., avoid `12px` or `#FF7A65`).   │
│ 8. TEST INTEGRITY: Any code change must preserve all 77 passing tests   │
│    in `backend/tests/test_luminia.py` and pass `oxlint` with 0 errors. │
└────────────────────────────────────────────────────────────────────────┘
```

#### Key Domain Terminology for AI Reasoning
- **Capacity Load**: Non-pathologizing term used across all user-facing layers for cognitive fatigue/burnout probability (mapped to: `Balanced`, `Elevated`, `High Load`).
- **Energy Points (EP)**: Cognitive weight units (1 to 10) assigned to tasks. Restorative tasks deduct energy points, preserving daily stamina.
- **Computational Productive Laziness (CPL)**: Algorithmic scheduling principle that dynamically enforces 15–45 min mandatory recovery blocks when capacity load exceeds calibrated thresholds.
- **Differential Privacy ($\epsilon, \delta$)**: Formal mathematical guarantee applied during local document chunk retrieval via Grislain's Exponential Noise Mechanism, preventing retrieval leakage across local client NDAs.
- **Refresh Token Rotation (RTR)**: Cryptographic pattern where each refresh token can only be used once. Attempting to reuse an old refresh token invalidates all tokens in its family (`family_id`).
- **HMAC Row Sealing**: Per-record digital signature (`HMAC-SHA256`) computed over canonical fields of `clients`, `tasks`, and `financial_forecasts` to detect out-of-band database tampering.

### 2.2 For Human Engineers, Designers & Users

For human contributors and users, Luminia delivers an uncompromising developer and user experience:
- **No API Keys Required**: Clone, install dependencies, and run. Everything works out of the box with zero external dependencies, no OpenAI/Anthropic accounts, and no monthly API bills.
- **First-Registrant Admin Bootstrap**: The first user to register on a fresh instance is automatically granted the `admin` role with full system management privileges.
- **Data Portability & Cryptographic Export**: Full database JSON export with SHA-256 manifest available via one click in the UI (`/api/privacy/export`). Your data is stored in standard SQLite (`backend/luminia.db`) on your disk.
- **Progressive Web App (PWA)**: Installable as a native macOS/Windows application shell via Chrome, Brave, or Safari with offline service worker caching (`sw.js`).
- **Ergonomic Safety**: Real-time webcam posture analysis without recording or storing any video frames; computer vision operates strictly on in-memory buffers with immediate disposal.

---

## 3. System Architecture & Component Topology

```
                                  USER BROWSER / PWA RUNTIME
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│  React 19 SPA (Vite 8, Lucide Icons, Apple HIG Foundation, CSS Tokens, Service Worker PWA)   │
│                                                                                              │
│  [Timeline]  [Inbox]  [AI Hub]  [Health]  [Finance]  [Marketing]  [Social]  [Privacy]  [Admin]│
│      │          │        │         │         │           │          │          │        │    │
│  ┌───┴──────────┴────────┴─────────┴─────────┴───────────┴──────────┴──────────┴────────┴──┐ │
│  │ Global Coordinator (`App.jsx`), AuthContext, ProtectedRoute, AdminRoute, FocusTrap       │ │
│  └──────────────────────────────────────────┬───────────────────────────────────────────────┘ │
│                                             │ HTTP / JSON REST (Cookies + Bearer) + WebSocket │
└─────────────────────────────────────────────┼─────────────────────────────────────────────────┘
                                              │
┌─────────────────────────────────────────────▼─────────────────────────────────────────────────┐
│                    WEB APPLICATION FIREWALL & INGRESS GATEWAY (PORT 8000)                     │
│  • Sliding-Window Rate Limiter (IP-based)       • Brute-Force Lockout & Account Throttling    │
│  • SQLi, XSS, Path Traversal Payload Inspection • Request Body Size Bounds (10MB Max)         │
│  • Security Headers: CSP, HSTS, X-Frame-Options: DENY, Referrer-Policy, Permissions-Policy    │
├─────────────────────────────────────────────┬─────────────────────────────────────────────────┤
│        SECURITY & CRYPTO CORE               │               FASTAPI API ROUTERS               │
│  ┌───────────────────────────────────────┐  │  ┌───────────────────────────────────────────┐  │
│  │ Argon2id Password Hashing             │  │  │ Authentication (`/api/auth`)               │  │
│  ├───────────────────────────────────────┤  │  │  - Register, Login, RTR Refresh, Me       │  │
│  │ Dual-Token JWT Engine (HS256 + RTR)   │  │  ├───────────────────────────────────────────┤  │
│  ├───────────────────────────────────────┤  │  │ Admin Command Center (`/api/admin`)        │  │
│  │ AES-256-GCM Field-Level Encryption    │  │  │  - User Lifecycle, Audit Trail, Health    │  │
│  ├───────────────────────────────────────┤  │  ├───────────────────────────────────────────┤  │
│  │ HMAC-SHA256 Integrity Verification    │  │  │ Social Analytics (`/api/social`)          │  │
│  ├───────────────────────────────────────┤  │  │  - Metrics Query, CSV/JSON Import, Sync   │  │
│  │ Hash-Chained Audit Logger (SHA-256)   │  │  ├───────────────────────────────────────────┤  │
│  └───────────────────────────────────────┘  │  │ Privacy & Vault (`/api/privacy`)           │  │
│                                             │  │  - Status Dials, HMAC Audit, GDPR Shred    │  │
├─────────────────────────────────────────────┤  ├───────────────────────────────────────────┤  │
│        ON-DEVICE NEURAL & AI ENGINES        │  │ Core Domain Routers                        │  │
│  ┌───────────────────────────────────────┐  │  │  - Tasks, Burnout, RAG, Finance, Ergonomics│  │
│  │ PyTorch Bi-LSTM (Capacity Load)       │  │  │  - Marketing, Settings, Socratic, Tone    │  │
│  ├───────────────────────────────────────┤  │  └───────────────────────────────────────────┘  │
│  │ Differentially Private RAG (DP-RAG)   │  │                                                 │
│  ├───────────────────────────────────────┤  │                                                 │
│  │ Socratic Scoping & Gap Decomposition  │  │                                                 │
│  ├───────────────────────────────────────┤  │                                                 │
│  │ Emotional Tone Guard Shield           │  │                                                 │
│  ├───────────────────────────────────────┤  │                                                 │
│  │ Computer Vision Postural Monitor      │  │                                                 │
│  └───────────────────────────────────────┘  │                                                 │
├─────────────────────────────────────────────┴─────────────────────────────────────────────────┤
│                          SQLITE 3 EMBEDDED DATA TIER (`luminia.db`)                           │
│   • Write-Ahead Logging (WAL) Mode   • Foreign Key Enforcement (`PRAGMA foreign_keys = ON`)   │
│   • Tables: users, user_profiles, refresh_tokens, security_audit_logs, social_metrics,        │
│             clients, tasks, telemetry_logs, burnout_assessments, documents, document_chunks,  │
│             financial_forecasts, settings, marketing_campaigns                                │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Core Functional Modules

### 4.1 Circadian Timeline & Energy Points (EP) Scheduler
The Timeline (`frontend/src/views/TimelineView.jsx`) visualizes your daily schedule mapped against your biological chronotype (`Morning Lark`, `Third Bird`, or `Night Owl`).
- **Energy Budgeting**: Every task specifies an `energy_points` weight (default: 2 EP). Scheduled tasks sum toward a configurable daily ceiling (default: 20 EP). Restorative tasks (meditation, walking, deep rest) subtract points.
- **Supportive Friction**: If the user attempts to schedule high-complexity tasks during days flagged with `Elevated` or `High Load` capacity risk, `TaskModal.jsx` intercepts the flow with ergonomic pause advisories.
- **Recurrence Engine**: Tasks support `daily`, `weekly`, and `monthly` recurrence rules. When completed, the backend automatically spawns the next occurrence while archiving the historical record.

### 4.2 Rapid Inbox, Triage & Dynamic Replan Engine
The Inbox (`frontend/src/views/InboxView.jsx`) provides frictionless capture for incoming demands, tasks, and ideas without premature commitment to calendar slots.
- **One-Click Scheduling**: Move items directly from the inbox onto the current timeline date with estimated durations and start times.
- **Replan Matrix (`ReplanView.jsx`)**: When days get derailed, the Replan engine batches unfinished tasks, allowing users to triage tasks with four atomic actions:
  1. `move_to_inbox`: De-schedule task back into raw intake.
  2. `reschedule`: Postpone to tomorrow or a specified date/time.
  3. `complete`: Mark done immediately.
  4. `delete`: Remove from registry.

### 4.3 Bi-LSTM Cognitive Capacity & Fatigue Diagnostics
Implemented in `backend/ai/burnout_engine.py`, this module deploys a **2-layer Bidirectional Long Short-Term Memory (Bi-LSTM)** neural network to evaluate continuous behavioral telemetry over a rolling 14-day temporal window.

#### Neural Architecture & Parameterization
```python
BiLSTMBurnoutModel(
    input_size=6,          # 6 normalized telemetry indicators
    hidden_size=64,        # 64 bidirectional hidden units (128 combined)
    num_layers=2,          # 2 stacked LSTM recurrent layers
    dropout=0.3,           # Inter-layer recurrent dropout
    fc1=Linear(128 -> 32), # Temporal pooling projection
    fc2=Linear(32 -> 1)    # Sigmoid capacity load risk output [0.0, 1.0]
)
```

#### 6 Telemetry Input Signals
| Signal Key | Metric Description | Baseline Mean | Baseline Std |
| :--- | :--- | :--- | :--- |
| `daily_active_hours` | Total active screen & application hours | $7.0\text{ h}$ | $2.5\text{ h}$ |
| `context_switch_frequency` | Application & window shifts per hour | $18.0\text{ sw/h}$ | $10.0\text{ sw/h}$ |
| `post_22_session_incidence`| Work sessions extending past 22:00 | $0.5\text{ h}$ | $1.2\text{ h}$ |
| `weekend_work` | Work sessions logged on Saturday/Sunday | $0.15$ | $0.35$ |
| `consecutive_high_load_days`| Sustained consecutive days above 8.5h | $1.5\text{ d}$ | $2.0\text{ d}$ |
| `keystroke_velocity_percentile`| Typing velocity drop indicating motor fatigue | $65.0\text{ pct}$ | $15.0\text{ pct}$ |

### 4.4 Differentially Private RAG (DP-RAG) Vault
Implemented in `backend/ai/dp_rag.py`, this module allows high-stakes freelancers to query contracts, NDA terms, and confidential deliverables without membership inference leakage.
- **Local Hashing Vectorizer**: 384-dimensional token projection using deterministic MurmurHash-style byte mapping.
- **Exponential Mechanism**: Given user budget $\epsilon$ (default: 1.0) and query sensitivity $\Delta u = 1.0$, chunk retrieval probabilities are perturbed:
  $$P(\text{chunk}_i) \propto \exp\left(\frac{\epsilon \cdot \text{score}(\text{chunk}_i)}{2 \cdot \Delta u}\right)$$

### 4.5 Socratic Project Scoping & Milestone Decomposition
Implemented in `backend/ai/socratic_agent.py`, this engine prevents scope creep and milestone ambiguity before client proposals are finalized:
1. **Ambiguity Analysis**: Heuristically scores client briefs for missing acceptance criteria, indefinite timelines, and unbounded revision clauses.
2. **Clarifying Questions**: Generates 3 targeted questions to force contract precision.
3. **Milestone Synthesis**: Automatically breaks monolithic projects into actionable subtasks with estimated hours and Energy Point weights.

### 4.6 Tone Guard Boundary Shield
Implemented in `backend/ai/tone_guard.py`, this module intercepts drafted client emails and messages, analyzing text for passive-aggressive friction, apologetic weakness, or boundary capitulation, offering assertive rewrites.

### 4.7 Computer Vision Ergonomics & Ocular Monitor
Implemented in `backend/ai/ergonomics.py`, this module runs an on-device facial and ocular detector using OpenCV Haar Cascades to monitor postural alignment, cervical spine tilt, screen distance, and blink velocity.
- **Zero Disk Retention**: Frames are processed as transient numpy byte buffers and instantly destroyed.

### 4.8 Freelance Economics, Cashflow & KPI Engine
Implemented in `backend/routes/finance.py`, this module computes live financial telemetry:
- **Effective Hourly Rate (EHR)**: Total billed revenue divided by actual recorded execution hours.
- **Run-Rate Projections**: 30-day and 90-day cashflow models combining contracted retainers with scheduled pipeline deliverables.
- **Schedule Adherence Score**: Percentage of tasks completed within their scheduled circadian window.

### 4.9 Performance Marketing Intelligence Hub
Implemented in `backend/routes/marketing.py`, this view calculates live advertising performance indicators (ROAS, CPC, CTR, CPA) with target breakeven thresholds.

### 4.10 Social Media Analytics Cockpit
Implemented in `backend/routes/social.py` and `frontend/src/views/SocialAnalyticsView.jsx`, this module unifies multi-platform creator and freelancer audience metrics:
- **Circular SVG Metric Rings**: Apple Health-style progress rings visualizing normalized impressions, reach, engagement rates, and watch time with fluid CSS animations.
- **Canvas-Based Sparklines**: Lightweight, high-performance trend charts showing 7-day velocity without third-party chart bundle bloat.
- **Air-Gapped Ingestion**: Zero-network CSV and JSON file drag-and-drop import with schema auto-detection and normalization.
- **Platform Adapters**: Extensible adapters for YouTube, Instagram, and X/Twitter supporting both local import and optional authenticated API synchronization (`backend/services/social_sync.py`).

### 4.11 Privacy & Cryptographic Vault
Implemented in `backend/routes/privacy.py` and `frontend/src/views/PrivacyVaultView.jsx`, this screen acts as the operational sovereignty dashboard:
- **Cryptographic Status Dials**: Animated gauges tracking Differential Privacy ($\epsilon$) expenditure, database integrity hash coverage percentage, and WAF threats neutralized.
- **One-Click Deep Integrity Audit**: Post request to `/api/privacy/verify-integrity` re-computes HMAC-SHA256 signatures across `clients`, `tasks`, and `financial_forecasts`, flagging any record modified out-of-band.
- **Cryptographic Key Salt Rotation**: Regenerates per-user CSPRNG salts (`secrets.token_hex(16)`), causing future profile data to derive new subkeys via HKDF.
- **GDPR Cascade Erasure (Cryptographic Shredder)**: Permanent cascade deletion removing all user data, active sessions, and profile keys while redacting audit log references.
- **Cryptographically Verified Export**: Generates full database archives paired with an immutable SHA-256 checksum manifest for verifiable data portability.

### 4.12 Admin Command Center & RBAC
Implemented in `backend/routes/admin.py` and `frontend/src/views/AdminView.jsx`, this view provides multi-user governance:
- **User Lifecycle Management**: Activate or deactivate accounts, view registration dates, and inspect failed login counters.
- **Role Escalation**: Promote or demote operators between `user` and `admin` roles with self-demotion prevention safeguards.
- **Paginated Hash-Chained Audit Trail**: View real-time security events (logins, failed attempts, token revokes, key rotations, WAF blocks) with expandable metadata inspectors.
- **System Health & Coverage**: Inspect database journal modes, PRAGMA foreign key status, and token family counts.

### 4.13 Web Application Firewall (WAF) & Ingress Protection
Implemented in `backend/core/waf.py`, this middleware wraps all HTTP traffic before it reaches API controllers:
- **Sliding-Window Rate Limiter**: Independent per-IP sliding windows for authentication endpoints (default: 10 req/min) and general endpoints (default: 200 req/min).
- **Brute-Force Lockout Defense**: Accounts with 5 consecutive failed logins trigger an automatic 15-minute lockout period (`WAF_LOCKOUT_MINUTES`).
- **Deep Payload Inspection**: Inspects query parameters, path strings, and request bodies for:
  - SQL Injection (`UNION SELECT`, `DROP TABLE`, `OR 1=1`, `INSERT INTO`, `EXEC`, `--`)
  - Cross-Site Scripting (`<script`, `javascript:`, `onerror=`, `onload=`, `<iframe>`)
  - Path Traversal (`../`, `..\`, `%2e%2e`)
- **Body Size Bounding**: Enforces a strict 10MB maximum request ceiling, rejecting oversized buffer attacks with HTTP 413.

### 4.14 Cryptographic Core: Argon2, AES-GCM, HMAC & Audit Chaining
Implemented in `backend/core/security.py`:
- **Password Hashing**: State-of-the-art Argon2id hashing with 4 rounds and 64MB memory cost.
- **JWT Authentication & RTR**: Access tokens (15-minute TTL) and refresh tokens (7-day TTL). Refresh tokens belong to cryptographic families; reuse of an invalidated token triggers revocation of the entire family.
- **Field-Level Encryption (FLE)**: AES-256-GCM authenticated encryption. Keys are derived from the master secret using HKDF-SHA256 and unique per-profile 32-byte salts.
- **HMAC Data Sealing**: Deterministic HMAC-SHA256 signatures over canonical dictionaries to detect database tampering.
- **Hash-Chained Audit Trails**: Every audit log entry incorporates the SHA-256 hash of the immediately preceding record, forming an immutable chain verified from genesis.

---

## 5. Apple Human Interface Guidelines (HIG) Design System

Luminia OS strictly adheres to Apple's design philosophy to deliver an elevated, focused, and distraction-free workspace:

```css
:root {
  /* Apple Cupertino Palette */
  --apple-blue: #0071E3;
  --apple-green: #30D158;
  --apple-orange: #FF9F0A;
  --apple-red: #FF453A;
  --apple-purple: #AF52DE;
  
  /* System Background Materials (Dark OLED) */
  --system-bg: #000000;
  --system-card-bg: rgba(28, 28, 30, 0.65);
  --system-card-hover: rgba(44, 44, 46, 0.75);
  --material-modal: rgba(30, 30, 32, 0.85);

  /* Mathematical Spatial Scale (8pt grid) */
  --space-1: 4px;   --space-2: 8px;   --space-3: 12px;  --space-4: 16px;
  --space-5: 20px;  --space-6: 24px;  --space-8: 32px;  --space-10: 40px;

  /* Typography Scale */
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif;
  --font-mono: "SF Mono", Menlo, Monaco, Consolas, monospace;
}
```

- **Translucent Materials**: Glass panels utilize `backdrop-filter: blur(25px) saturate(180%)` with subtle borders (`rgba(255, 255, 255, 0.08)`).
- **Floating Bottom Dock**: Translucent quick-access navigation dock with SVG iconography, active indicators, notification badges, and a quick-add action button.
- **Accessible Focus Trapping**: Modals incorporate `focus-trap-react` and ARIA labels, ensuring seamless keyboard navigation.

---

## 6. Data Tier & SQLite Database Schema

Luminia OS uses an embedded SQLite 3 engine operating in **Write-Ahead Logging (WAL)** mode with strict foreign key constraints.

```sql
-- 1. Users (Authentication & RBAC)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    hashed_password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',          -- 'admin' or 'user'
    is_active INTEGER DEFAULT 1,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TEXT,                          -- ISO timestamp or NULL
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- 2. User Profiles (PIE & Cryptographic Salt)
CREATE TABLE IF NOT EXISTS user_profiles (
    user_id INTEGER PRIMARY KEY,
    full_name TEXT,
    display_name TEXT,
    avatar_path TEXT,
    bio TEXT,
    chronotype TEXT DEFAULT 'Morning Lark',
    preferences_json TEXT DEFAULT '{}',
    encryption_salt TEXT NOT NULL,              -- 32-byte hex salt for HKDF
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Refresh Tokens (RTR & Family Tracking)
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    jti TEXT NOT NULL UNIQUE,                   -- Token UUID
    family_id TEXT NOT NULL,                    -- Family UUID for rotation detection
    is_revoked INTEGER DEFAULT 0,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Security Audit Logs (Hash-Chained)
CREATE TABLE IF NOT EXISTS security_audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    user_id INTEGER,
    action TEXT NOT NULL,                       -- 'login', 'register', 'token_reuse_detected', etc.
    ip_address TEXT,
    details TEXT,                               -- JSON event payload
    integrity_hash TEXT NOT NULL,               -- HMAC-SHA256 signature
    previous_hash TEXT,                         -- SHA-256 of prior record (Chain link)
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 5. Social Media Analytics Metrics
CREATE TABLE IF NOT EXISTS social_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    platform TEXT NOT NULL,                     -- 'youtube', 'instagram', 'twitter', 'custom'
    handle TEXT NOT NULL,
    date TEXT NOT NULL,
    impressions INTEGER DEFAULT 0,
    reach INTEGER DEFAULT 0,
    engagement_rate REAL DEFAULT 0.0,
    followers INTEGER DEFAULT 0,
    watch_time_minutes REAL DEFAULT 0.0,
    clicks INTEGER DEFAULT 0,
    estimated_revenue REAL DEFAULT 0.0,
    raw_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL,
    UNIQUE(platform, handle, date)
);

-- 6. Clients (CRM & Economics)
CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    company TEXT,
    email TEXT,
    hourly_rate REAL DEFAULT 85.0,
    importance_score REAL DEFAULT 0.8,
    relationship_health_score REAL DEFAULT 0.85,
    total_billed REAL DEFAULT 0.0,
    outstanding_invoices REAL DEFAULT 0.0,
    comms_history TEXT DEFAULT '[]',
    integrity_hash TEXT                         -- HMAC Row Seal
);

-- 7. Tasks (Intelligent Scheduler)
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'Work',
    color TEXT DEFAULT '#FF7A65',
    icon TEXT DEFAULT 'file-text',
    energy_points INTEGER DEFAULT 2,
    is_restorative INTEGER DEFAULT 0,
    client_id INTEGER,
    deadline TEXT,
    estimated_hours REAL DEFAULT 1.0,
    scheduled_date TEXT,
    start_time TEXT,
    status TEXT DEFAULT 'inbox',                -- 'inbox', 'scheduled', 'completed', 'deferred'
    recurrence_rule TEXT DEFAULT 'none',
    subtasks TEXT DEFAULT '[]',
    priority_score REAL DEFAULT 0.5,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    integrity_hash TEXT,                        -- HMAC Row Seal
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL
);

-- Additional core tables: telemetry_logs, burnout_assessments, documents, 
-- document_chunks, financial_forecasts, settings, marketing_campaigns.
```

---

## 7. Complete REST & WebSocket API Specification

All authenticated routes accept access tokens via `Authorization: Bearer <token>` header or `luminia_access_token` HttpOnly cookie.

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register first admin or standard user account |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password; issue dual token pair |
| `POST` | `/api/auth/refresh` | Public | Rotate refresh token; revokes family upon reuse detection |
| `POST` | `/api/auth/logout` | Authenticated | Invalidate current user's active refresh tokens |
| `GET` | `/api/auth/me` | Authenticated | Return profile of current authenticated user |

### Admin Governance (`/api/admin`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/users` | Admin | List all registered users and account status |
| `PUT` | `/api/admin/users/{id}/status` | Admin | Toggle user active/deactivated state |
| `PUT` | `/api/admin/users/{id}/role` | Admin | Promote/demote between `user` and `admin` |
| `GET` | `/api/admin/audit-logs` | Admin | Paginated security audit logs with hash checks |
| `GET` | `/api/admin/system-health` | Admin | Database journal mode, table counts, session stats |
| `POST` | `/api/admin/sessions/terminate-all`| Admin | Mass revocation of all active sessions |

### Social Media Analytics (`/api/social`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/social/metrics` | Authenticated | Query stored cross-platform social performance |
| `POST` | `/api/social/import` | Authenticated | Air-gapped JSON metrics array import |
| `POST` | `/api/social/import-csv` | Authenticated | Air-gapped CSV text upload and normalization |
| `POST` | `/api/social/sync/{platform}` | Authenticated | Live API synchronization (YouTube, Instagram, X) |

### Privacy & Cryptographic Vault (`/api/privacy`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/privacy/status` | Authenticated | DP budget, encryption coverage, and WAF metrics |
| `POST` | `/api/privacy/verify-integrity` | Authenticated | HMAC audit over clients, tasks, and forecasts |
| `POST` | `/api/privacy/rotate-key` | Authenticated | Regenerate CSPRNG salt & re-derive HKDF key |
| `DELETE`| `/api/privacy/shred-user/{id}` | Admin | GDPR Right to Erasure cascade purge |
| `GET` | `/api/privacy/export` | Authenticated | Full JSON database export with SHA-256 manifest |

### Tasks & Scheduler (`/api/tasks`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks` | Public/Auth | List tasks with optional status and date filters |
| `POST` | `/api/tasks` | Public/Auth | Create new task with EP weight and recurrence |
| `GET` | `/api/tasks/{id}` | Public/Auth | Retrieve single task record |
| `PUT` | `/api/tasks/{id}` | Public/Auth | Update task properties, schedule, or subtasks |
| `DELETE`| `/api/tasks/{id}` | Public/Auth | Delete task record |
| `POST` | `/api/tasks/{id}/toggle-subtask`| Public/Auth | Atomic checklist item completion toggle |
| `POST` | `/api/tasks/replan` | Public/Auth | Execute triage actions (`move_to_inbox`, etc.) |
| `POST` | `/api/tasks/prioritize-all` | Public/Auth | Compute multi-factor priority index |

### Cognitive Capacity & Diagnostics (`/api/burnout`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/burnout/status` | Public/Auth | Read-only capacity load state & SHAP attributions |
| `POST` | `/api/burnout/assess` | Public/Auth | Trigger Bi-LSTM inference and record assessment |
| `POST` | `/api/burnout/telemetry` | Public/Auth | Ingest daily behavioral indicators |
| `GET` | `/api/burnout/benchmarks`| Public/Auth | Accuracy comparison benchmarks (Bi-LSTM vs XGBoost)|

### WebSocket Real-Time Stream
| Protocol | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `WS` | `/api/telemetry/stream` | Public/Auth | 5-second periodic capacity load evaluation broadcast |

---

## 8. Repository Tree & Directory Map

```
fin_proj/
├── backend/                      # Python 3.11+ FastAPI Server
│   ├── ai/                       # On-Device Neural & AI Engines
│   │   ├── burnout_engine.py     # 2-layer PyTorch Bi-LSTM & KernelSHAP attribution
│   │   ├── dp_rag.py             # Grislain Exponential Mechanism & LocalEmbedder
│   │   ├── ergonomics.py         # OpenCV Haar Cascade posture & blink monitor
│   │   ├── hybrid_router.py      # DP-sanitized local/cloud hybrid proxy
│   │   ├── socratic_agent.py     # 3-stage scoping agent & gap analyzer
│   │   ├── task_prioritizer.py   # Multi-factor priority index & CPL calculator
│   │   └── tone_guard.py         # Linguistic tension detector & assertive rewriter
│   ├── core/                     # Enterprise Security, WAF & Cryptography
│   │   ├── __init__.py           # Core package exports
│   │   ├── security.py           # Argon2id, JWT, AES-256-GCM, HMAC, Audit Logger
│   │   └── waf.py                # Rate limiting, brute-force lockout, payload scanning
│   ├── routes/                   # API Route Controllers
│   │   ├── admin.py              # User management, audit logs, system health
│   │   ├── auth.py               # Registration, login, token rotation, logout
│   │   ├── burnout.py            # Capacity load endpoints (`/api/burnout`)
│   │   ├── ergonomics.py         # Posture and camera endpoints (`/api/ergonomics`)
│   │   ├── finance.py            # Financial overview, CRM, and KPIs (`/api/finance`)
│   │   ├── marketing.py          # Ad campaign tracking & ROAS (`/api/marketing`)
│   │   ├── privacy.py            # Integrity verification, key rotation, GDPR shred
│   │   ├── rag.py                # Differentially private document vault (`/api/rag`)
│   │   ├── settings.py           # Preferences & JSON data portability
│   │   ├── social.py             # Social metrics query & CSV/JSON import
│   │   ├── socratic.py           # Brief decomposition & task injection
│   │   ├── tasks.py              # Task CRUD, replan, subtasks, recurrence
│   │   └── tone.py               # Boundary coaching & rewrites
│   ├── services/                 # External Integration & Sync Services
│   │   ├── __init__.py           # Services package exports
│   │   └── social_sync.py        # YouTube, Instagram, and X/Twitter adapters
│   ├── tests/                    # Automated Test Suite
│   │   └── test_luminia.py       # 77 Pytest specifications (56 original + 21 security)
│   ├── db.py                     # SQLite connection context, WAL, migrations, seeds
│   ├── luminia.db                # SQLite embedded database file (WAL mode)
│   └── main.py                   # App entrypoint, WAF middleware, WebSocket, static files
│
└── frontend/                     # React 19 Single Page Application
    ├── public/
    │   ├── favicon.svg           # Cupertino vector icon
    │   ├── manifest.json         # PWA progressive web app manifest
    │   └── sw.js                 # PWA Service Worker offline cache
    ├── src/
    │   ├── components/           # Reusable Apple HIG UI Components
    │   │   ├── AdminRoute.jsx    # Admin-only route guard
    │   │   ├── AuthModal.jsx     # Cupertino glassmorphic sign-in/sign-up sheet
    │   │   ├── Dock.jsx          # Translucent floating bottom dock
    │   │   ├── ErrorBoundary.jsx # React error boundary catching render faults
    │   │   ├── Header.jsx        # Top status bar, capacity badge, theme toggle
    │   │   ├── ProtectedRoute.jsx# Authentication route guard
    │   │   ├── SkeletonLoader.jsx# Shimmer placeholder for loading states
    │   │   ├── SubtasksModal.jsx # Checklist modal with focus trap
    │   │   └── TaskModal.jsx     # Task sheet with supportive friction alerts
    │   ├── contexts/             # React State Contexts
    │   │   └── AuthContext.jsx   # User session, login/logout, auto token refresh
    │   ├── views/                # Primary Application Views
    │   │   ├── AdminView.jsx     # Admin Command Center & audit log viewer
    │   │   ├── AIHubView.jsx     # AI Suite (Bi-LSTM, DP-RAG, Socratic, Tone)
    │   │   ├── FinanceView.jsx   # Cashflow, client retainers, and EHR KPIs
    │   │   ├── HealthView.jsx    # Capacity budget, 14-day chart, ergonomics
    │   │   ├── InboxView.jsx     # Rapid task triage and timeline scheduling
    │   │   ├── MarketingView.jsx # Ad campaign ROI & marketing performance
    │   │   ├── PrivacyVaultView.jsx # Cryptographic dials, HMAC audit, GDPR shredder
    │   │   ├── ReplanView.jsx    # End-of-day replanning and deferral matrix
    │   │   ├── SettingsView.jsx  # Chronotype, DP budget, and JSON export/import
    │   │   ├── SocialAnalyticsView.jsx # Audience metrics cockpit with SVG rings
    │   │   └── TimelineView.jsx  # Circadian schedule, subtasks, prioritization
    │   ├── App.css               # Container layout rules
    │   ├── App.jsx               # Top coordinator, route table, modal gates
    │   ├── index.css             # Apple HIG design tokens & ADA-grade styles
    │   └── main.jsx              # React DOM mounting entrypoint
    ├── index.html                # HTML5 application shell
    ├── package.json              # Frontend package manifest
    └── vite.config.js            # Vite 8 build & development configuration
```

---

## 9. Getting Started & Installation

### 9.1 Prerequisites
- **Python**: Version `3.11` or higher (Python `3.12` and `3.14` fully tested and supported).
- **Node.js**: Version `18.0.0` or higher.
- **Package Managers**: `pip` (Python) and `npm` (Node.js).

### 9.2 Native Local Launch (macOS / Linux / Windows)

#### Option A: Quick Launch Script (macOS / Linux)
```bash
chmod +x run_luminia.sh
./run_luminia.sh
```

#### Option B: Windows PowerShell Setup
```powershell
# 1. Clone repository and navigate to root
cd C:\path\to\fin_proj

# 2. Set up Python virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Initialize database schema & seeds
$env:PYTHONPATH="."
python backend\db.py

# 5. Set up and build frontend
cd frontend
npm install
npm run build
cd ..

# 6. Launch Luminia OS Backend
python run_backend.py
```

#### Option C: Dual-Process Development Mode (Hot Reloading)

**Terminal 1 (Backend API with WAF active):**
```bash
source venv/bin/activate  # or .\venv\Scripts\Activate.ps1
PYTHONPATH=. uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

**Terminal 2 (Frontend Vite Dev Server):**
```bash
cd frontend
npm run dev
```
- Frontend UI: `http://localhost:5173`
- Backend API & Swagger: `http://localhost:8000/docs`

### 9.3 Environment Configuration (`.env`)
Copy `.env.example` to `.env` to customize local runtime settings:
```ini
# Server Host & Port
LUMINIA_HOST=127.0.0.1
LUMINIA_PORT=8000
LUMINIA_ENV=development

# Database Path (Defaults to backend/luminia.db)
LUMINIA_DB_PATH=backend/luminia.db

# Authentication & Dual-Token JWT Configuration
LUMINIA_JWT_SECRET=luminia-dev-jwt-secret-change-in-production-000000000000000000000000
LUMINIA_JWT_ACCESS_TTL_MINUTES=15
LUMINIA_JWT_REFRESH_TTL_DAYS=7

# Field-Level Encryption Master Secret (AES-256-GCM + HKDF)
LUMINIA_MASTER_SECRET=luminia-dev-master-secret-change-in-production-00000000000000000000

# Social API Keys (Optional — for live ingestion only; CSV/JSON is 100% air-gapped)
YOUTUBE_API_KEY=
INSTAGRAM_ACCESS_TOKEN=
TWITTER_BEARER_TOKEN=

# Web Application Firewall (WAF) Configuration
WAF_AUTH_RATE_LIMIT=10
WAF_GENERAL_RATE_LIMIT=200
WAF_LOCKOUT_MINUTES=15

# Allowed CORS Origins (Comma-separated)
LUMINIA_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:8000
```

---

## 10. Testing, Verification & CI/CD Pipeline

Luminia OS enforces reliability through **77 comprehensive automated test specifications** in `backend/tests/test_luminia.py` combining unit, integration, neural, and security regression vectors:

```bash
# Run the complete test suite
PYTHONPATH=. pytest backend/tests/test_luminia.py -v --tb=short
```

### Breakdown of the 77 Automated Tests
1. **Core Domain & Neural Specifications (56 Tests)**:
   - Bi-LSTM 14-day temporal capacity inference and KernelSHAP attribution.
   - Differentially Private RAG exponential mechanism, token projection bounds, and epsilon calibration.
   - Socratic project brief decomposition, milestone injection, and scope gap scoring.
   - Emotional tone guard friction scoring and assertive rewriting.
   - Computer vision webcam posture classification and blink rate detection.
   - Financial KPIs (Effective Hourly Rate, 90-day run-rate, schedule adherence).
   - Dynamic replan engine, recurrence generation, and subtask hierarchy.
   - Database foreign key cascade enforcement, WAL journal mode verification.
2. **Enterprise Security & Cryptographic Core (21 New Tests)**:
   - `test_auth_register_first_user_is_admin`: Verifies first-registrant admin bootstrap.
   - `test_auth_register_subsequent_user_is_user`: Verifies default `user` role assignment.
   - `test_auth_login_valid_credentials`: Verifies JWT issuance and HttpOnly cookie assignment.
   - `test_auth_login_invalid_password`: Verifies 401 response and failure counter increment.
   - `test_auth_brute_force_lockout`: Verifies account lockout triggering after 5 failed attempts.
   - `test_auth_refresh_token_rotation`: Verifies RTR issuance and old token revocation.
   - `test_auth_refresh_token_reuse_detection`: Verifies entire family revocation upon reuse attack.
   - `test_auth_logout_revokes_tokens`: Verifies session destruction across all active tokens.
   - `test_auth_protected_route_no_token`: Verifies 401 response on unauthenticated access.
   - `test_admin_route_requires_admin_role`: Verifies 403 response for non-admin operators.
   - `test_waf_rate_limiting`: Verifies sliding-window 429 response under high-frequency probing.
   - `test_waf_sql_injection_blocked`: Verifies 400 rejection on SQL injection payloads.
   - `test_waf_xss_blocked`: Verifies 400 rejection on `<script>` and event-handler injection.
   - `test_waf_payload_size_limit`: Verifies 413/400 rejection on payloads exceeding 10MB.
   - `test_hmac_integrity_verification`: Verifies constant-time signature validation.
   - `test_hmac_tamper_detection`: Verifies signature failure on altered records.
   - `test_aes_gcm_encrypt_decrypt_cycle`: Verifies AES-256-GCM round-trip plaintext recovery.
   - `test_aes_gcm_wrong_key_fails`: Verifies decryption failure when supplied with an altered salt.
   - `test_social_import_csv`: Verifies normalized ingestion and query of CSV metric rows.
   - `test_privacy_shred_user`: Verifies complete GDPR cascade data erasure.
   - `test_audit_log_hash_chain`: Verifies mathematical integrity linking audit log records.

---

## 11. Security, Threat Model & Cryptographic Invariants

Luminia is engineered to operate safely under hostile network conditions (such as public Wi-Fi) with formal defensive layers:

| Threat Vector | Defense Mechanism | File / Component |
| :--- | :--- | :--- |
| **Data Exfiltration** | Air-gapped execution; zero telemetry egress; on-device neural processing. | System Invariant |
| **Credential Cracking** | Argon2id password hashing (64MB RAM, 4 rounds) with brute-force lockout. | `backend/core/security.py` |
| **Session Hijacking** | Short-lived access JWTs (15 min) + HttpOnly SameSite=Strict cookies + RTR. | `backend/routes/auth.py` |
| **Token Theft & Replay** | Refresh Token Rotation (RTR); reuse of any old token invalidates family. | `backend/routes/auth.py` |
| **SQL Injection** | Parameterized SQLite queries + WAF pattern rejection gateway. | `backend/core/waf.py` |
| **Cross-Site Scripting (XSS)**| Strict CSP (`script-src 'self'`), React escaping, WAF payload sanitization. | `backend/main.py` |
| **Clickjacking** | Hardened `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'`. | `backend/main.py` |
| **Out-of-Band DB Tampering**| HMAC-SHA256 digital seals on clients, tasks, and forecasts with audit scan. | `backend/core/security.py` |
| **Audit Log Repudiation** | Hash-chained log rows where record $N$ seals SHA-256 hash of record $N-1$. | `backend/core/security.py` |
| **PII Data at Rest** | Field-level encryption using AES-256-GCM with per-user HKDF salts. | `backend/core/security.py` |
| **Denial of Service (DoS)** | IP sliding-window rate limiting (10 auth/min, 200 gen/min) + 10MB size bound.| `backend/core/waf.py` |
| **Membership Inference** | Differential Privacy ($\epsilon=1.0, \delta=10^{-5}$) on all RAG vector chunk retrieval.| `backend/ai/dp_rag.py` |

---

## 12. Contributing Guidelines & Development Conventions

We welcome contributions from both human engineers and AI coding assistants. Please adhere to the following conventions:

### Python & Backend Conventions
- **Code Style**: Format according to PEP 8. Use explicit type hints (`str | None`, `dict[str, Any]`).
- **Endpoint Structure**: Use FastAPI routers with specific prefixes (`/api/tasks`, `/api/social`, `/api/privacy`).
- **Connection Hygiene**: Use `with get_db_context() as conn:`. Pass `conn=conn` into any helper (such as `log_security_event`) to avoid connection re-entry deadlocks.
- **Migration Safety**: Always use idempotent column addition (`PRAGMA table_info`) when modifying existing tables in `backend/db.py`.

### React & Frontend Conventions
- **Design Tokens First**: Always reference CSS custom variables in `index.css` for margins, padding, border radii, and colors. Do not hardcode arbitrary hex values.
- **Accessibility (a11y)**: Use `<FocusTrap>` on all interactive sheets and modals. Provide visible focus indicators and accessible button labels.
- **Route Protection**: Wrap sensitive routes with `<ProtectedRoute>` and administration views with `<AdminRoute>`.

---

## 13. License & Scientific Foundations

### License
Luminia Sovereign OS is open-source software licensed under the [MIT License](LICENSE). You are free to inspect, modify, and distribute it for personal and commercial applications.

### Scientific Foundations & Citations
- **Differential Privacy in Information Retrieval**: Adapted from Grislain (2024), *The Exponential Mechanism for Differentially Private Top-K Selection*.
- **Temporal Neural Sequence Modeling**: Bi-LSTM architectures adapted from Hochreiter & Schmidhuber (1997) and Graves et al. (2005).
- **Attribution & Interpretability**: KernelSHAP methodology based on Lundberg & Lee (2017), *A Unified Approach to Interpreting Model Predictions*.
- **Key Derivation & Cryptographic Primitives**: HKDF RFC 5869, Argon2 RFC 9106, and AES-GCM NIST SP 800-38D.
- **User Interface Aesthetics**: Engineered in strict adherence to the Apple Human Interface Guidelines (Cupertino, CA).

---

<p align="center">
  <b>Luminia Sovereign OS</b> — <i>Reclaiming cognitive and cryptographic sovereignty for the independent mind.</i>
</p>
