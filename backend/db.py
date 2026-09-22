import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta


def get_db_path():
    return os.getenv("LUMINIA_DB_PATH", os.path.join(os.path.dirname(__file__), "luminia.db"))

def get_db():
    conn = sqlite3.connect(get_db_path(), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    return conn

@contextmanager
def get_db_context():
    conn = get_db()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.executescript("""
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
        comms_history TEXT DEFAULT '[]'
    );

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
        actual_hours REAL DEFAULT 0.0,
        complexity INTEGER DEFAULT 2,
        revenue REAL DEFAULT 0.0,
        status TEXT DEFAULT 'scheduled',
        scheduled_date TEXT,
        start_time TEXT,
        duration_minutes INTEGER DEFAULT 30,
        priority_score REAL DEFAULT 0.0,
        subtasks TEXT DEFAULT '[]',
        recurrence_rule TEXT,
        created_at TEXT,
        updated_at TEXT,
        FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS telemetry_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL UNIQUE,
        active_session_hours REAL NOT NULL,
        context_switch_frequency REAL NOT NULL,
        post_22_session_incidence REAL NOT NULL,
        weekend_work INTEGER NOT NULL,
        consecutive_high_load_days INTEGER NOT NULL,
        keystroke_velocity_percentile REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS burnout_assessments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        risk_score REAL NOT NULL,
        warning_level TEXT NOT NULL,
        shap_attributions TEXT NOT NULL,
        natural_language_explanation TEXT NOT NULL,
        recommendations TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS marketing_campaigns (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        campaign_name TEXT NOT NULL,
        spend REAL DEFAULT 0.0,
        impressions INTEGER DEFAULT 0,
        clicks INTEGER DEFAULT 0,
        conversions INTEGER DEFAULT 0,
        revenue REAL DEFAULT 0.0,
        created_at TEXT,
        updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        client_name TEXT,
        is_nda INTEGER DEFAULT 1,
        file_type TEXT DEFAULT 'text/plain',
        content TEXT NOT NULL,
        created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS document_chunks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        document_id INTEGER NOT NULL,
        chunk_index INTEGER NOT NULL,
        content TEXT NOT NULL,
        embedding BLOB NOT NULL,
        FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS financial_forecasts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        month TEXT NOT NULL UNIQUE,
        projected_revenue REAL NOT NULL,
        target_revenue REAL NOT NULL,
        actual_revenue REAL NOT NULL,
        pending_invoices REAL NOT NULL,
        pipeline_deals REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
    );

    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        hashed_password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        is_active INTEGER DEFAULT 1,
        failed_login_attempts INTEGER DEFAULT 0,
        locked_until TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
        user_id INTEGER PRIMARY KEY,
        full_name TEXT,
        display_name TEXT,
        avatar_path TEXT,
        bio TEXT,
        chronotype TEXT DEFAULT 'Morning Lark',
        preferences_json TEXT DEFAULT '{}',
        encryption_salt TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        jti TEXT NOT NULL UNIQUE,
        family_id TEXT NOT NULL,
        is_revoked INTEGER DEFAULT 0,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS security_audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        user_id INTEGER,
        action TEXT NOT NULL,
        ip_address TEXT,
        details TEXT,
        integrity_hash TEXT NOT NULL,
        previous_hash TEXT,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS social_metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        platform TEXT NOT NULL,
        handle TEXT,
        date TEXT NOT NULL,
        impressions INTEGER DEFAULT 0,
        reach INTEGER DEFAULT 0,
        engagement_rate REAL DEFAULT 0.0,
        followers INTEGER DEFAULT 0,
        watch_time_minutes REAL DEFAULT 0.0,
        clicks INTEGER DEFAULT 0,
        estimated_revenue REAL DEFAULT 0.0,
        raw_json TEXT,
        created_at TEXT NOT NULL,
        UNIQUE(platform, handle, date)
    );
    """)

    # Migration block
    cursor.execute("PRAGMA table_info(tasks)")
    columns = [col["name"] for col in cursor.fetchall()]
    if "recurrence_rule" not in columns:
        cursor.execute("ALTER TABLE tasks ADD COLUMN recurrence_rule TEXT")

    # Integrity hash column migrations
    for table in ("clients", "tasks", "financial_forecasts"):
        cursor.execute(f"PRAGMA table_info({table})")
        cols = [col["name"] for col in cursor.fetchall()]
        if "integrity_hash" not in cols:
            cursor.execute(f"ALTER TABLE {table} ADD COLUMN integrity_hash TEXT")

    conn.commit()
    seed_initial_data(conn)
    conn.close()

def seed_initial_data(conn):
    cursor = conn.cursor()

    default_settings = {
        "daily_energy_limit": "20",
        "dp_epsilon": "1.0",
        "chronotype": "Morning Lark (Peak: 08:00 - 13:00)",
        "notifications_enabled": "true",
        "alert_at_start": "true",
        "alert_at_end": "true",
        "alert_5_min_before": "true",
        "alert_sound": "Nudge",
        "camera_monitoring_active": "false"
    }
    for k, v in default_settings.items():
        cursor.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v))

    cursor.execute("SELECT COUNT(*) FROM clients")
    if cursor.fetchone()[0] == 0:
        clients_data = [
            ("Helena Lindqvist", "Nordic Fintech AB", "helena@nordicfintech.se", 110.0, 0.95, 0.88, 14200.0, 3200.0, json.dumps([
                {"date": "2026-09-02", "sender": "Helena", "message": "Can you check the compliance clause for GDPR audit in the updated design by Thursday?"},
                {"date": "2026-09-03", "sender": "You", "message": "Reviewed the design spec. Everything complies with local storage and consent principles."}
            ])),
            ("Marcus Vance", "Vance Health Tech", "marcus@vancehealth.io", 95.0, 0.85, 0.72, 8500.0, 1500.0, json.dumps([
                {"date": "2026-09-01", "sender": "Marcus", "message": "We need the responsive dashboard refactor done before Monday demo."},
                {"date": "2026-09-02", "sender": "Marcus", "message": "Is this on track? The board needs to see the real-time telemetry component."}
            ])),
            ("Aisha Patel", "Aura Creative Studio", "aisha@aurastudio.design", 85.0, 0.70, 0.94, 5600.0, 0.0, json.dumps([
                {"date": "2026-08-28", "sender": "Aisha", "message": "Love the brand system icons! Looking forward to the typography scale."}
            ]))
        ]
        cursor.executemany("""
            INSERT INTO clients (name, company, email, hourly_rate, importance_score, relationship_health_score, total_billed, outstanding_invoices, comms_history)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, clients_data)

    cursor.execute("SELECT COUNT(*) FROM tasks")
    if cursor.fetchone()[0] == 0:
        today_str = datetime.now().strftime("%Y-%m-%d")
        tasks_data = [

            ("Rise and Shine", "Morning wake up, hydration, and stretching", "Health", "#FF7A65", "sun", 1, 1, None, None, 0.5, 0.5, 1, 0.0, "completed", today_str, "08:00", 5, 0.2, json.dumps([{"id": 1, "title": "Glass of water", "completed": True}, {"id": 2, "title": "Light stretch", "completed": True}]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Get Started with Structured!", "Review day priorities and calibrate task energy limit", "Work", "#FF7A65", "check-circle", 2, 0, None, None, 0.5, 0.5, 2, 0.0, "completed", today_str, "08:05", 5, 0.4, json.dumps([{"id": 1, "title": "Inspect timeline", "completed": True}]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Add Your First Task", "Create incoming sprint deliverables for Nordic Fintech", "Work", "#FF7A65", "plus-circle", 3, 0, 1, "2026-09-04T18:00", 1.0, 0.0, 3, 220.0, "scheduled", today_str, "08:10", 5, 0.85, json.dumps([{"id": 1, "title": "Review client brief", "completed": False}, {"id": 2, "title": "Map wireframes", "completed": False}, {"id": 3, "title": "Export asset bundle", "completed": False}, {"id": 4, "title": "QA check", "completed": False}, {"id": 5, "title": "Submit prototype", "completed": False}]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Fill Your Inbox", "Capture pending thoughts, client inquiries, and ideas", "Work", "#FF7A65", "inbox", 1, 0, None, None, 0.5, 0.0, 1, 0.0, "scheduled", today_str, "08:10", 5, 0.5, json.dumps([]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Make It Your Own", "Customize colors, alert sounds, and DP epsilon privacy settings", "Work", "#FF7A65", "settings", 2, 0, None, None, 0.5, 0.0, 2, 0.0, "scheduled", today_str, "08:15", 5, 0.6, json.dumps([{"id": 1, "title": "Set theme", "completed": True}, {"id": 2, "title": "Calibrate sound", "completed": False}, {"id": 3, "title": "Configure privacy budget", "completed": False}, {"id": 4, "title": "Sync local directory", "completed": False}, {"id": 5, "title": "Test notification", "completed": False}]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Deep Work: Bi-LSTM Telemetry Pipeline", "Implement PyTorch continuous rolling window inference engine", "Code", "#4AA8FF", "code", 4, 0, 2, "2026-09-04T13:00", 3.0, 0.0, 4, 450.0, "scheduled", today_str, "09:00", 180, 0.92, json.dumps([{"id": 1, "title": "Rolling 14-day tensor builder", "completed": True}, {"id": 2, "title": "Bi-LSTM 2-layer forward pass", "completed": True}, {"id": 3, "title": "SHAP additive attribution calculation", "completed": False}]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Computational Productive Laziness: Rest Block", "Mandatory cognitive cooldown & posture reset", "Health", "#67D5B5", "coffee", 0, 1, None, None, 0.5, 0.0, 1, 0.0, "scheduled", today_str, "14:30", 30, 0.1, json.dumps([{"id": 1, "title": "Step away from screen", "completed": False}, {"id": 2, "title": "Drink tea / hydrate", "completed": False}]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Wind Down", "Review completed milestones, update financial forecast, close workspace", "Personal", "#7B61FF", "moon", 1, 1, None, None, 0.5, 0.0, 1, 0.0, "scheduled", today_str, "22:00", 30, 0.3, json.dumps([]), datetime.now().isoformat(), datetime.now().isoformat()),

            ("Draft proposal for AI safety workshop", "Prepare slide outline and pricing tier for corporate training", "Work", "#F8A145", "file-text", 3, 0, None, "2026-09-10T12:00", 2.0, 0.0, 3, 800.0, "inbox", None, None, 60, 0.65, json.dumps([]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Audit local dependencies for offline compliance", "Ensure no API tokens or external telemetry calls exist in codebase", "Code", "#4AA8FF", "shield", 2, 0, None, None, 1.5, 0.0, 2, 0.0, "inbox", None, None, 45, 0.72, json.dumps([]), datetime.now().isoformat(), datetime.now().isoformat()),
            ("Order ergonomic vertical mouse", "Reduce forearm pronation and wrist tension during long sprints", "Health", "#67D5B5", "shopping-cart", 1, 1, None, None, 0.2, 0.0, 1, 0.0, "inbox", None, None, 15, 0.4, json.dumps([]), datetime.now().isoformat(), datetime.now().isoformat())
        ]
        cursor.executemany("""
            INSERT INTO tasks (title, description, category, color, icon, energy_points, is_restorative, client_id, deadline, estimated_hours, actual_hours, complexity, revenue, status, scheduled_date, start_time, duration_minutes, priority_score, subtasks, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, tasks_data)

    cursor.execute("SELECT COUNT(*) FROM telemetry_logs")
    if cursor.fetchone()[0] == 0:
        base_date = datetime.now() - timedelta(days=14)

        telemetry_samples = [
            (0, 6.2, 14.5, 0.0, 0, 0, 62.0),
            (1, 6.5, 16.0, 0.0, 0, 0, 65.0),
            (2, 7.0, 18.2, 0.0, 0, 1, 68.0),
            (3, 6.8, 17.0, 0.0, 0, 1, 70.0),
            (4, 7.5, 19.5, 0.5, 0, 1, 72.0),
            (5, 8.2, 24.0, 1.2, 1, 2, 76.0),
            (6, 8.0, 22.5, 1.0, 1, 3, 78.0),
            (7, 8.8, 26.0, 1.5, 0, 4, 81.0),
            (8, 9.2, 29.5, 2.0, 0, 5, 83.0),
            (9, 9.5, 31.0, 2.2, 0, 6, 86.0),
            (10, 10.1, 35.2, 2.8, 0, 7, 89.0),
            (11, 10.8, 38.0, 3.2, 0, 8, 91.0),
            (12, 11.2, 41.5, 3.5, 1, 9, 93.0),
            (13, 11.8, 44.0, 4.0, 1, 10, 95.0),
        ]
        for offset, hours, switches, post22, weekend, highload, velocity in telemetry_samples:
            d_str = (base_date + timedelta(days=offset)).strftime("%Y-%m-%d")
            cursor.execute("""
                INSERT INTO telemetry_logs (date, active_session_hours, context_switch_frequency, post_22_session_incidence, weekend_work, consecutive_high_load_days, keystroke_velocity_percentile)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (d_str, hours, switches, post22, weekend, highload, velocity))

    cursor.execute("SELECT COUNT(*) FROM financial_forecasts")
    if cursor.fetchone()[0] == 0:
        forecast_data = [
            ("2026-07", 7800.0, 8000.0, 8100.0, 0.0, 2000.0),
            ("2026-08", 9200.0, 8500.0, 9400.0, 1500.0, 3500.0),
            ("2026-09", 11500.0, 9500.0, 4700.0, 4700.0, 6800.0),
            ("2026-10", 12800.0, 10000.0, 0.0, 0.0, 9200.0),
            ("2026-11", 13500.0, 10000.0, 0.0, 0.0, 11000.0),
            ("2026-12", 14000.0, 10500.0, 0.0, 0.0, 12500.0)
        ]
        cursor.executemany("""
            INSERT INTO financial_forecasts (month, projected_revenue, target_revenue, actual_revenue, pending_invoices, pipeline_deals)
            VALUES (?, ?, ?, ?, ?, ?)
        """, forecast_data)

    cursor.execute("SELECT COUNT(*) FROM documents")
    if cursor.fetchone()[0] == 0:
        docs = [
            ("Nordic Fintech Client Master Services Agreement & NDA", "Nordic Fintech AB", 1, """CONFIDENTIALITY AND INTELLECTUAL PROPERTY AGREEMENT
Between: Nordic Fintech AB ("Client") and Independent Consultant ("Contractor").
1. Confidential Information: All proprietary software code, API specifications, user transaction data, and architecture diagrams shared under this agreement are strictly confidential.
2. Non-Disclosure Obligations: Contractor agrees not to transmit, upload, or process any confidential materials on third-party public cloud services or AI models without written consent.
3. Deliverables and Acceptance: The Contractor will deliver the Mobile Banking Security Module by September 30, 2026. Payment terms are net 15 days upon milestone verification.
4. Data Privacy: All customer records must be handled in compliance with GDPR Art 25 (Data protection by design and by default) and differential privacy standards.
5. Termination and IP Transfer: Upon full payment of outstanding invoices, all rights, title, and interest in deliverables transfer irrevocably to Nordic Fintech AB."""),
            ("Vance Health Tech System Architecture & Telemetry Specs", "Vance Health Tech", 1, """TECHNICAL SPECIFICATION: VANCE WEARABLE HEALTH TELEMETRY
Overview: Integration guidelines for continuous bio-signal ingestion and physiological risk estimation.
Data Dictionary:
- HRV (Heart Rate Variability): Sampled at 100Hz, aggregated into RMSSD 5-minute rolling epochs.
- Sleep Latency & REM Duration: Extracted from nocturnal actigraphy.
- Workload Stress Index (WSI): Calculated as a composite of context switching velocity, screen session duration, and nocturnal screen incidence.
Security Policy: Data must remain on the edge node. No unencrypted transmission of raw physiological telemetry over unauthenticated channels.
API Contracts: The telemetry agent pushes updates to the local SQLite database via asynchronous FIFO buffer."""),
            ("Luminia Autonomous System Architecture Whitepaper", "Internal", 0, """LUMINIA ARCHITECTURAL MANIFESTO
1. Computational Productive Laziness (CPL): Incorporating worker rest as an active scheduling parameter produces superlinear productivity over extended horizons.
2. Differential Privacy Exponential Mechanism: Retrieval-Augmented Generation perturbed with calibrated noise provides mathematical proof of bounded privacy loss (epsilon, delta).
3. 2-Layer Bidirectional LSTM: Captures temporal progression across 14-day rolling windows to identify early burnout signals before clinical manifestation.
4. Edge Sovereignty: Absolute zero dependency on commercial cloud servers for core inference.""")
        ]
        for title, client, is_nda, content in docs:
            cursor.execute("""
                INSERT INTO documents (title, client_name, is_nda, file_type, content, created_at)
                VALUES (?, ?, ?, 'text/plain', ?, ?)
            """, (title, client, is_nda, content, datetime.now().isoformat()))

    conn.commit()

if __name__ == "__main__":
    init_db()
