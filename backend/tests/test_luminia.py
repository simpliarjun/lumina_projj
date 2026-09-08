import os
import tempfile
import pytest
import numpy as np
from fastapi.testclient import TestClient

# Setup isolated test database before loading application modules
_test_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_test_db_path = _test_db.name
_test_db.close()
os.environ["LUMINIA_DB_PATH"] = _test_db_path

from backend.main import app
from backend.db import init_db, get_db
from backend.ai.burnout_engine import burnout_engine
from backend.ai.dp_rag import dp_rag_pipeline, chunk_text
from backend.ai.task_prioritizer import task_prioritizer
from backend.ai.socratic_agent import socratic_agent
from backend.ai.tone_guard import emotional_tone_guard
from backend.ai.ergonomics import ergonomic_monitor

client = TestClient(app)

@pytest.fixture(scope="session", autouse=True)
def setup_test_environment():
    """Initialize test SQLite database with complete schemas and seeds."""
    init_db()
    yield
    # Teardown isolated test database
    if os.path.exists(_test_db_path):
        try:
            os.remove(_test_db_path)
        except OSError:
            pass

# ---------------------------------------------------------
# 1. System Health & Gateway Root Tests
# ---------------------------------------------------------
def test_health_endpoint():
    """Verify that /api/health returns operational status and local-first sovereign mode."""
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "Operational"
    assert data["mode"] == "Air-Gapped Local-First"
    assert data["version"] == "1.0.0"

def test_root_endpoint():
    """Verify / serves either the SPA index.html or fallback JSON API information."""
    res = client.get("/")
    assert res.status_code == 200
    content_type = res.headers.get("content-type", "")
    if "application/json" in content_type:
        data = res.json()
        assert data["status"] == "Operational"
    else:
        assert "html" in res.text.lower()

# ---------------------------------------------------------
# 2. Bi-LSTM Continuous Burnout Engine Tests
# ---------------------------------------------------------
def test_bilstm_burnout_inference():
    """Verify 2-layer Bi-LSTM forward pass and output bounds."""
    # Construct synthetic 14-day telemetry (14, 6)
    healthy_telemetry = np.array([[6.0, 12.0, 0.0, 0, 0, 60.0]] * 14, dtype=np.float32)
    score, level = burnout_engine.predict(healthy_telemetry)
    assert 0.0 <= score <= 1.0
    assert level in ["normal", "warning", "alert"]

    # Compute SHAP attributions
    shap = burnout_engine.compute_shap_attributions(healthy_telemetry)
    assert "attributions" in shap
    assert "natural_language_explanation" in shap
    assert len(shap["14_day_trajectory"]) == 14

def test_burnout_api_endpoints():
    """Verify /api/burnout/status and /api/burnout/benchmarks."""
    # GET status
    res = client.get("/api/burnout/status")
    assert res.status_code == 200
    data = res.json()
    assert "risk_score" in data
    assert "warning_level" in data
    assert "attributions" in data
    assert "natural_language_explanation" in data
    assert "14_day_trajectory" in data
    assert len(data["14_day_trajectory"]) == 14

    # GET benchmarks
    bench_res = client.get("/api/burnout/benchmarks")
    assert bench_res.status_code == 200
    bench = bench_res.json()
    assert "models" in bench
    models = {m["name"]: m["f1_score"] for m in bench["models"]}
    assert "Bi-LSTM (Luminia)" in models
    assert models["Bi-LSTM (Luminia)"] >= 0.90

    # POST new telemetry entry
    new_telemetry = {
        "date": "2026-09-08",
        "active_session_hours": 7.5,
        "context_switch_frequency": 22.0,
        "post_22_session_incidence": 1.0,
        "weekend_work": 0,
        "consecutive_high_load_days": 2,
        "keystroke_velocity_percentile": 75.0
    }
    post_res = client.post("/api/burnout/telemetry", json=new_telemetry)
    assert post_res.status_code == 200
    assert post_res.json()["status"] == "logged"

# ---------------------------------------------------------
# 3. Differentially Private RAG Tests
# ---------------------------------------------------------
def test_dp_rag_exponential_mechanism():
    """Verify Exponential Mechanism noise calibration and document retrieval."""
    chunks = [
        {"document_id": 1, "document_title": "NDA Doc", "chunk_index": 0, "content": "Client confidentiality agreement clause 2: no public cloud models.", "embedding": dp_rag_pipeline.embedder.encode("Client confidentiality agreement clause 2: no public cloud models."), "is_nda": 1},
        {"document_id": 2, "document_title": "Design Doc", "chunk_index": 0, "content": "Figma design tokens and typography scale.", "embedding": dp_rag_pipeline.embedder.encode("Figma design tokens and typography scale."), "is_nda": 0}
    ]
    res = dp_rag_pipeline.exponential_mechanism_retrieval(
        query="confidentiality clause",
        chunks=chunks,
        epsilon=1.0,
        top_k=1
    )
    assert "results" in res
    assert len(res["results"]) == 1
    assert "privacy_stats" in res
    assert res["privacy_stats"]["epsilon"] == 1.0
    assert "Air-Gapped" in res["privacy_stats"]["cloud_leakage_risk"]
    assert "synthesized_answer" in res

def test_dp_rag_api_endpoints():
    """Verify /api/rag/documents and /api/rag/search endpoints."""
    # GET documents
    docs_res = client.get("/api/rag/documents")
    assert docs_res.status_code == 200
    docs = docs_res.json()
    assert isinstance(docs, list)
    assert len(docs) >= 1

    # POST search with epsilon = 0.8
    search_payload = {
        "query": "What are the non-disclosure terms regarding public cloud models?",
        "epsilon": 0.8,
        "top_k": 2
    }
    search_res = client.post("/api/rag/search", json=search_payload)
    assert search_res.status_code == 200
    search_data = search_res.json()
    assert "results" in search_data
    assert "synthesized_answer" in search_data
    assert search_data["privacy_stats"]["epsilon"] == 0.8
    assert "Air-Gapped" in search_data["privacy_stats"]["cloud_leakage_risk"]

# ---------------------------------------------------------
# 4. Multi-Factor Task Prioritizer & CPL Tests
# ---------------------------------------------------------
def test_task_prioritization():
    """Verify priority computation composite index formula."""
    task = {
        "deadline": "2026-09-04T18:00:00",
        "estimated_hours": 2.0,
        "complexity": 3,
        "revenue": 350.0
    }
    p = task_prioritizer.compute_priority(task, client_importance=0.9, historical_velocity=1.0)
    assert 0.0 <= p <= 1.0

def test_tasks_api_endpoints():
    """Verify full CRUD lifecycle and replan actions on /api/tasks."""
    # GET tasks
    res = client.get("/api/tasks")
    assert res.status_code == 200
    tasks = res.json()
    assert isinstance(tasks, list)
    assert len(tasks) > 0

    # POST create task
    new_task = {
        "title": "Robust CI/CD Task",
        "description": "Testing full task pipeline",
        "category": "Code",
        "color": "#4AA8FF",
        "energy_points": 3,
        "status": "inbox",
        "deadline": "2026-09-15T18:00:00",
        "estimated_hours": 2.5,
        "revenue": 450.0
    }
    create_res = client.post("/api/tasks", json=new_task)
    assert create_res.status_code == 200
    created = create_res.json()
    assert created["title"] == "Robust CI/CD Task"
    task_id = created["id"]

    # Toggle task status
    toggle_res = client.post(f"/api/tasks/{task_id}/toggle")
    assert toggle_res.status_code == 200
    assert toggle_res.json()["status"] == "completed"

    # Re-toggle to uncomplete
    toggle_res2 = client.post(f"/api/tasks/{task_id}/toggle")
    assert toggle_res2.status_code == 200
    assert toggle_res2.json()["status"] == "scheduled"

    # Update subtasks
    subtasks_payload = {
        "subtasks": [
            {"id": "s1", "title": "Run pytest", "completed": True},
            {"id": "s2", "title": "Run oxlint", "completed": False}
        ]
    }
    sub_res = client.post(f"/api/tasks/{task_id}/subtasks", json=subtasks_payload)
    assert sub_res.status_code == 200
    assert len(sub_res.json()["subtasks"]) == 2

    # Replan action - Reschedule
    replan_res = client.post("/api/tasks/replan", json={
        "task_id": task_id,
        "action": "reschedule",
        "new_date": "2026-09-12",
        "new_time": "14:00"
    })
    assert replan_res.status_code == 200
    assert replan_res.json()["scheduled_date"] == "2026-09-12"

    # DELETE task
    del_res = client.delete(f"/api/tasks/{task_id}")
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "deleted"

    # DELETE non-existent task returns 404
    del_res_404 = client.delete("/api/tasks/999999")
    assert del_res_404.status_code == 404

# ---------------------------------------------------------
# 5. Socratic Project Scoping Agent Tests
# ---------------------------------------------------------
def test_socratic_agent():
    """Verify 3-stage specification gap detection and task decomposition."""
    brief = "Build an offline sync architecture for fintech mobile client"
    analysis = socratic_agent.analyze_and_decompose(brief)
    assert "decomposed_tasks" in analysis
    assert len(analysis["decomposed_tasks"]) >= 3
    assert len(analysis["identified_gaps"]) >= 1

def test_socratic_api_endpoints():
    """Verify /api/socratic/analyze and /api/socratic/clarify."""
    analyze_res = client.post("/api/socratic/analyze", json={
        "brief_text": "Develop client onboarding module with biometric verification and NDA signature"
    })
    assert analyze_res.status_code == 200
    data = analyze_res.json()
    assert "identified_gaps" in data
    assert "scope_creep_risks" in data
    assert "decomposed_tasks" in data

    clarify_res = client.post("/api/socratic/clarify", json={
        "brief_text": "Develop client onboarding module",
        "answers": {
            "authentication_standards": "Passkeys / WebAuthn only",
            "offline_support": "Full read-write offline sync"
        }
    })
    assert clarify_res.status_code == 200
    clarified = clarify_res.json()
    assert "refined_scope" in clarified
    assert "finalized_tasks" in clarified

# ---------------------------------------------------------
# 6. Emotional Tone Guard & Boundary Preservation Tests
# ---------------------------------------------------------
def test_tone_guard():
    """Verify friction detection and polite rewrite synthesis."""
    tense_draft = "As per my last email, this is completely unacceptable and a waste of my time!"
    tone_result = emotional_tone_guard.analyze_tone(tense_draft, "Client X")
    assert tone_result["friction_risk_score"] > 0.4
    assert len(tone_result["detected_signals"]) >= 1
    assert "suggested_rewrite" in tone_result

def test_tone_api_endpoints():
    """Verify /api/tone/analyze and /api/tone/rewrite."""
    analyze_res = client.post("/api/tone/analyze", json={
        "text": "As per my last email, this delay is completely unacceptable and a waste of my time!",
        "recipient": "Nordic Fintech"
    })
    assert analyze_res.status_code == 200
    data = analyze_res.json()
    assert data["friction_risk_score"] > 0.35
    assert "polite_boundary" in data["detected_signals"] or len(data["detected_signals"]) >= 1

    rewrite_res = client.post("/api/tone/rewrite", json={
        "text": "Stop adding extra features for free. This wasn't in our agreement.",
        "recipient": "Startup Founder",
        "target_style": "firm_professional"
    })
    assert rewrite_res.status_code == 200
    rewrite_data = rewrite_res.json()
    assert "suggested_rewrite" in rewrite_data
    assert len(rewrite_data["suggested_rewrite"]) > 10

# ---------------------------------------------------------
# 7. Financial & Sovereign Settings Tests
# ---------------------------------------------------------
def test_finance_api_endpoints():
    """Verify /api/finance/overview and /api/finance/clients."""
    res = client.get("/api/finance/overview")
    assert res.status_code == 200
    overview = res.json()
    assert "monthly_forecasts" in overview
    assert "total_outstanding_invoices" in overview
    assert "sdg_economic_security_status" in overview

    clients_res = client.get("/api/finance/clients")
    assert clients_res.status_code == 200
    clients = clients_res.json()
    assert isinstance(clients, list)
    assert len(clients) >= 1
    assert "relationship_health_score" in clients[0]

def test_settings_api_endpoints():
    """Verify /api/settings GET and POST."""
    get_res = client.get("/api/settings")
    assert get_res.status_code == 200
    settings = get_res.json()
    assert "dp_epsilon" in settings
    assert "chronotype" in settings

    # Update settings
    update_res = client.post("/api/settings", json={
        "dp_epsilon": "0.5",
        "chronotype": "Morning Lark",
        "daily_energy_limit": "24"
    })
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["dp_epsilon"] == "0.5"
    assert updated["chronotype"] == "Morning Lark"

# ---------------------------------------------------------
# 8. Ergonomics Posture & Blink Diagnostics
# ---------------------------------------------------------
def test_ergonomics_api():
    """Verify /api/ergonomics/status and synthetic frame diagnostics."""
    status_res = client.get("/api/ergonomics/status")
    assert status_res.status_code == 200
    status = status_res.json()
    assert "posture_status" in status
    assert "blink_rate_bpm" in status
    assert "ergonomic_score" in status

    # Synthetic blank base64 frame
    frame_res = client.post("/api/ergonomics/analyze-frame", json={
        "image_base64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
    })
    assert frame_res.status_code == 200
    res_data = frame_res.json()
    assert "tilt_angle_degrees" in res_data
    assert "distance_status" in res_data

# ---------------------------------------------------------
# 9. Defensive Security, Input Validation & GDPR Bounds
# ---------------------------------------------------------
def test_security_cors_policy():
    """Verify CORS policy restricts arbitrary untrusted origins."""
    res = client.options("/api/tasks", headers={
        "Origin": "https://evil-untrusted-cloud-tracker.com",
        "Access-Control-Request-Method": "GET"
    })
    # Untrusted origin should not receive Access-Control-Allow-Origin: https://evil-untrusted-cloud-tracker.com
    assert res.headers.get("access-control-allow-origin") != "https://evil-untrusted-cloud-tracker.com"

def test_security_sql_injection_defense():
    """Verify tasks update route safely handles unexpected / malicious key injections."""
    # Create task to update
    task_res = client.post("/api/tasks", json={"title": "Target Task for Injection Test"})
    task_id = task_res.json()["id"]

    # Attempt updating with an unauthorized SQL injection column
    update_res = client.put(f"/api/tasks/{task_id}", json={
        "title": "Clean Title",
        "non_existent_column; DROP TABLE tasks; --": "malicious"
    })
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["title"] == "Clean Title"

    # Verify tasks table is intact
    check_res = client.get(f"/api/tasks")
    assert check_res.status_code == 200
    assert any(t["id"] == task_id for t in check_res.json())

def test_security_rag_query_bounds():
    """Verify DP-RAG endpoint enforces strict bounds on epsilon and query length."""
    # Negative epsilon must be rejected
    neg_eps = client.post("/api/rag/query", json={
        "query": "What is the policy?",
        "epsilon": -1.0
    })
    assert neg_eps.status_code == 422

    # Epsilon = 0 must be rejected (would cause divide by zero)
    zero_eps = client.post("/api/rag/query", json={
        "query": "What is the policy?",
        "epsilon": 0.0
    })
    assert zero_eps.status_code == 422

    # Empty query must be rejected
    empty_q = client.post("/api/rag/query", json={
        "query": "",
        "epsilon": 1.0
    })
    assert empty_q.status_code == 422

def test_security_burnout_telemetry_bounds():
    """Verify telemetry ingestion rejects out-of-bounds metrics and invalid dates."""
    # Impossible hours (> 24) must be rejected
    invalid_hours = client.post("/api/burnout/telemetry", json={
        "date": "2026-09-08",
        "active_session_hours": 35.0,
        "context_switch_frequency": 12.0,
        "post_22_session_incidence": 0.0,
        "weekend_work": 0,
        "consecutive_high_load_days": 1,
        "keystroke_velocity_percentile": 75.0
    })
    assert invalid_hours.status_code == 422

    # Negative hours must be rejected
    neg_hours = client.post("/api/burnout/telemetry", json={
        "date": "2026-09-08",
        "active_session_hours": -5.0,
        "context_switch_frequency": 12.0,
        "post_22_session_incidence": 0.0,
        "weekend_work": 0,
        "consecutive_high_load_days": 1,
        "keystroke_velocity_percentile": 75.0
    })
    assert neg_hours.status_code == 422

    # Malformed date format must be rejected
    invalid_date = client.post("/api/burnout/telemetry", json={
        "date": "08/09/2026",
        "active_session_hours": 8.0,
        "context_switch_frequency": 12.0,
        "post_22_session_incidence": 0.0,
        "weekend_work": 0,
        "consecutive_high_load_days": 1,
        "keystroke_velocity_percentile": 75.0
    })
    assert invalid_date.status_code == 422

def test_security_gdpr_right_to_erasure():
    """Verify right-to-erasure deletion of sensitive documents and client records."""
    # Create and delete document
    doc_res = client.post("/api/rag/documents", json={
        "title": "Temporary Sensitive NDA",
        "client_name": "Temporary Client",
        "is_nda": 1,
        "content": "Secret intellectual property to be erased."
    })
    doc_id = doc_res.json()["document_id"]

    del_doc = client.delete(f"/api/rag/documents/{doc_id}")
    assert del_doc.status_code == 200
    assert del_doc.json()["deleted_id"] == doc_id

    # Verify subsequent delete returns 404
    del_again = client.delete(f"/api/rag/documents/{doc_id}")
    assert del_again.status_code == 404

    # Create and delete client
    client_res = client.post("/api/finance/clients", json={
        "name": "Erasure Subject",
        "company": "Subject Corp",
        "email": "subject@example.com"
    })
    c_id = client_res.json()["client_id"]

    del_client = client.delete(f"/api/finance/clients/{c_id}")
    assert del_client.status_code == 200
    assert del_client.json()["deleted_id"] == c_id

    # Verify subsequent delete returns 404
    del_client_again = client.delete(f"/api/finance/clients/{c_id}")
    assert del_client_again.status_code == 404

def test_security_replan_action_whitelist():
    """Verify replan endpoint strictly validates action parameter."""
    task_res = client.post("/api/tasks", json={"title": "Replan Action Security Test"})
    task_id = task_res.json()["id"]

    # Invalid action string must be rejected
    invalid_action = client.post("/api/tasks/replan", json={
        "task_id": task_id,
        "action": "unauthorized_arbitrary_eval_action"
    })
    assert invalid_action.status_code == 422

