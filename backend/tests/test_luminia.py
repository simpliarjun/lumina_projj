import os
import tempfile

import pytest
import numpy as np

from fastapi.testclient import TestClient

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
    init_db()
    yield

    if os.path.exists(_test_db_path):
        try:
            os.remove(_test_db_path)
        except OSError:
            pass

def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "Operational"
    assert data["mode"] == "Air-Gapped Local-First"
    assert data["version"] == "1.0.0"

def test_root_endpoint():
    res = client.get("/")
    assert res.status_code == 200
    content_type = res.headers.get("content-type", "")
    if "application/json" in content_type:
        data = res.json()
        assert data["status"] == "Operational"
    else:
        assert "html" in res.text.lower()

def test_bilstm_burnout_inference():

    healthy_telemetry = np.array([[6.0, 12.0, 0.0, 0, 0, 60.0]] * 14, dtype=np.float32)
    score, level = burnout_engine.predict(healthy_telemetry)
    assert 0.0 <= score <= 1.0
    assert level in ["normal", "warning", "alert"]

    shap = burnout_engine.compute_shap_attributions(healthy_telemetry)
    assert "attributions" in shap
    assert "natural_language_explanation" in shap
    assert len(shap["14_day_trajectory"]) == 14

def test_burnout_api_endpoints():

    res = client.get("/api/burnout/status")
    assert res.status_code == 200
    data = res.json()
    assert "risk_score" in data
    assert "warning_level" in data
    assert "attributions" in data
    assert "natural_language_explanation" in data
    assert "14_day_trajectory" in data
    assert len(data["14_day_trajectory"]) == 14

    bench_res = client.get("/api/burnout/benchmarks")
    assert bench_res.status_code == 200
    bench = bench_res.json()
    assert "models" in bench
    models = {m["name"]: m["f1_score"] for m in bench["models"]}
    assert "Bi-LSTM (Luminia)" in models
    assert models["Bi-LSTM (Luminia)"] >= 0.90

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

def test_dp_rag_exponential_mechanism():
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

    docs_res = client.get("/api/rag/documents")
    assert docs_res.status_code == 200
    docs = docs_res.json()
    assert isinstance(docs, list)
    assert len(docs) >= 1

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

def test_task_prioritization():
    task = {
        "deadline": "2026-09-04T18:00:00",
        "estimated_hours": 2.0,
        "complexity": 3,
        "revenue": 350.0
    }
    p = task_prioritizer.compute_priority(task, client_importance=0.9, historical_velocity=1.0)
    assert 0.0 <= p <= 1.0

def test_tasks_api_endpoints():

    res = client.get("/api/tasks")
    assert res.status_code == 200
    tasks = res.json()
    assert isinstance(tasks, list)
    assert len(tasks) > 0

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

    toggle_res = client.post(f"/api/tasks/{task_id}/toggle")
    assert toggle_res.status_code == 200
    assert toggle_res.json()["status"] == "completed"

    toggle_res2 = client.post(f"/api/tasks/{task_id}/toggle")
    assert toggle_res2.status_code == 200
    assert toggle_res2.json()["status"] == "scheduled"

    subtasks_payload = {
        "subtasks": [
            {"id": "s1", "title": "Run pytest", "completed": True},
            {"id": "s2", "title": "Run oxlint", "completed": False}
        ]
    }
    sub_res = client.post(f"/api/tasks/{task_id}/subtasks", json=subtasks_payload)
    assert sub_res.status_code == 200
    assert len(sub_res.json()["subtasks"]) == 2

    replan_res = client.post("/api/tasks/replan", json={
        "task_id": task_id,
        "action": "reschedule",
        "new_date": "2026-09-12",
        "new_time": "14:00"
    })
    assert replan_res.status_code == 200
    assert replan_res.json()["scheduled_date"] == "2026-09-12"

    del_res = client.delete(f"/api/tasks/{task_id}")
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "deleted"

    del_res_404 = client.delete("/api/tasks/999999")
    assert del_res_404.status_code == 404

def test_socratic_agent():
    brief = "Build an offline sync architecture for fintech mobile client"
    analysis = socratic_agent.analyze_and_decompose(brief)
    assert "decomposed_tasks" in analysis
    assert len(analysis["decomposed_tasks"]) >= 3
    assert len(analysis["identified_gaps"]) >= 1

def test_socratic_api_endpoints():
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

def test_tone_guard():
    tense_draft = "As per my last email, this is completely unacceptable and a waste of my time!"
    tone_result = emotional_tone_guard.analyze_tone(tense_draft, "Client X")
    assert tone_result["friction_risk_score"] > 0.4
    assert len(tone_result["detected_signals"]) >= 1
    assert "suggested_rewrite" in tone_result

def test_tone_api_endpoints():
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

def test_finance_api_endpoints():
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
    get_res = client.get("/api/settings")
    assert get_res.status_code == 200
    settings = get_res.json()
    assert "dp_epsilon" in settings
    assert "chronotype" in settings

    update_res = client.post("/api/settings", json={
        "dp_epsilon": "0.5",
        "chronotype": "Morning Lark",
        "daily_energy_limit": "24"
    })
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["dp_epsilon"] == "0.5"
    assert updated["chronotype"] == "Morning Lark"

def test_ergonomics_api():
    status_res = client.get("/api/ergonomics/status")
    assert status_res.status_code == 200
    status = status_res.json()
    assert "posture_status" in status
    assert "blink_rate_bpm" in status
    assert "ergonomic_score" in status

    frame_res = client.post("/api/ergonomics/analyze-frame", json={
        "image_base64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
    })
    assert frame_res.status_code == 200
    res_data = frame_res.json()
    assert "tilt_angle_degrees" in res_data
    assert "distance_status" in res_data

def test_security_cors_policy():
    res = client.options("/api/tasks", headers={
        "Origin": "https://evil-untrusted-cloud-tracker.com",
        "Access-Control-Request-Method": "GET"
    })

    assert res.headers.get("access-control-allow-origin") != "https://evil-untrusted-cloud-tracker.com"

def test_security_sql_injection_defense():

    task_res = client.post("/api/tasks", json={"title": "Target Task for Injection Test"})
    task_id = task_res.json()["id"]

    update_res = client.put(f"/api/tasks/{task_id}", json={
        "title": "Clean Title",
        "non_existent_column; DROP TABLE tasks; --": "malicious"
    })
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["title"] == "Clean Title"

    check_res = client.get(f"/api/tasks")
    assert check_res.status_code == 200
    assert any(t["id"] == task_id for t in check_res.json())

def test_security_rag_query_bounds():

    neg_eps = client.post("/api/rag/query", json={
        "query": "What is the policy?",
        "epsilon": -1.0
    })
    assert neg_eps.status_code == 422

    zero_eps = client.post("/api/rag/query", json={
        "query": "What is the policy?",
        "epsilon": 0.0
    })
    assert zero_eps.status_code == 422

    empty_q = client.post("/api/rag/query", json={
        "query": "",
        "epsilon": 1.0
    })
    assert empty_q.status_code == 422

def test_security_burnout_telemetry_bounds():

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

    del_again = client.delete(f"/api/rag/documents/{doc_id}")
    assert del_again.status_code == 404

    client_res = client.post("/api/finance/clients", json={
        "name": "Erasure Subject",
        "company": "Subject Corp",
        "email": "subject@example.com"
    })
    c_id = client_res.json()["client_id"]

    del_client = client.delete(f"/api/finance/clients/{c_id}")
    assert del_client.status_code == 200
    assert del_client.json()["deleted_id"] == c_id

    del_client_again = client.delete(f"/api/finance/clients/{c_id}")
    assert del_client_again.status_code == 404

def test_security_replan_action_whitelist():
    task_res = client.post("/api/tasks", json={"title": "Replan Action Security Test"})
    task_id = task_res.json()["id"]

    invalid_action = client.post("/api/tasks/replan", json={
        "task_id": task_id,
        "action": "unauthorized_arbitrary_eval_action"
    })
    assert invalid_action.status_code == 422

def test_security_http_response_headers():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "SAMEORIGIN"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert "camera=(self)" in res.headers.get("permissions-policy", "")
    assert res.headers.get("x-xss-protection") == "1; mode=block"

def test_security_sqlite_foreign_keys_and_wal():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("PRAGMA foreign_keys;")
    fk_enabled = cursor.fetchone()[0]
    cursor.execute("PRAGMA journal_mode;")
    journal_mode = cursor.fetchone()[0]
    conn.close()
    assert fk_enabled == 1
    assert str(journal_mode).lower() in ("wal", "memory")

def test_security_task_date_time_validation():

    res_bad_date = client.post("/api/tasks", json={
        "title": "Bad Date Task",
        "scheduled_date": "2026/09/04"
    })
    assert res_bad_date.status_code == 422

    res_bad_time = client.post("/api/tasks", json={
        "title": "Bad Time Task",
        "start_time": "25:00"
    })
    assert res_bad_time.status_code == 422

    res_valid = client.post("/api/tasks", json={
        "title": "Valid Scheduled Task",
        "scheduled_date": "2026-09-04",
        "start_time": "14:30",
        "deadline": "2026-09-10T18:00:00"
    })
    assert res_valid.status_code == 200
    assert res_valid.json()["scheduled_date"] == "2026-09-04"
    assert res_valid.json()["start_time"] == "14:30"

def test_security_subtask_schema_resilience():
    task_res = client.post("/api/tasks", json={
        "title": "Resilient Subtasks Task",
        "subtasks": [
            {"id": 1, "title": "Valid Item", "completed": False},
            {"id": 2},
            "string_instead_of_dict"
        ]
    })
    assert task_res.status_code == 200
    task_id = task_res.json()["id"]

    res_toggle = client.post(f"/api/tasks/{task_id}/toggle-subtask?subtask_id=1")
    assert res_toggle.status_code == 200

    res_toggle_2 = client.post(f"/api/tasks/{task_id}/toggle-subtask?subtask_id=2")
    assert res_toggle_2.status_code == 200

    res_toggle_none = client.post(f"/api/tasks/{task_id}/toggle-subtask?subtask_id=999")
    assert res_toggle_none.status_code == 200

def test_security_settings_key_whitelist():

    update_res = client.post("/api/settings", json={
        "settings": {
            "valid_safe_key": "123",
            "invalid key with spaces": "malformed",
            "injection;--": "malformed"
        }
    })
    assert update_res.status_code == 200
    all_settings = update_res.json()
    assert "valid_safe_key" in all_settings
    assert "invalid key with spaces" not in all_settings
    assert "injection;--" not in all_settings

def test_security_finance_client_email_validation():

    bad_email = client.post("/api/finance/clients", json={
        "name": "Test Client",
        "email": "invalid-email-no-domain"
    })
    assert bad_email.status_code == 422

    good_email = client.post("/api/finance/clients", json={
        "name": "Valid Client",
        "email": "client.contact@company.org"
    })
    assert good_email.status_code == 200

def test_security_local_embedder_determinism():
    from backend.ai.dp_rag import LocalEmbedder
    embedder_a = LocalEmbedder()
    embedder_b = LocalEmbedder()

    vec_a = embedder_a.encode("Sovereign edge data protection and differential privacy")
    vec_b = embedder_b.encode("Sovereign edge data protection and differential privacy")

    similarity = float(np.dot(vec_a, vec_b))
    assert np.isclose(similarity, 1.0, atol=1e-5)

def test_security_ergonomics_malformed_image_defense():

    res_corrupt = client.post("/api/ergonomics/analyze-frame", json={
        "image_base64": "not_a_valid_base64_data_string_!!!"
    })
    assert res_corrupt.status_code == 200
    data = res_corrupt.json()
    assert "posture_status" in data

    res_none = client.post("/api/ergonomics/analyze-frame", json={"image_base64": None})
    assert res_none.status_code == 200

def test_edge_case_task_whitespace_title():
    res_spaces = client.post("/api/tasks", json={"title": "     "})
    assert res_spaces.status_code == 422

    res_tabs = client.post("/api/tasks", json={"title": "\t\n  \r "})
    assert res_tabs.status_code == 422

def test_edge_case_task_replan_nonexistent():
    res_replan = client.post("/api/tasks/replan", json={
        "task_id": 999999,
        "action": "move_to_inbox"
    })
    assert res_replan.status_code == 404

def test_edge_case_task_prioritizer_none_values():
    task_with_nones = {
        "title": "Task with Nones",
        "deadline": None,
        "estimated_hours": None,
        "complexity": None,
        "revenue": None,
        "client_importance": None
    }
    p = task_prioritizer.compute_priority(task_with_nones)
    assert isinstance(p, float)
    assert 0.0 <= p <= 1.0

    schedule_res = task_prioritizer.prioritize_and_schedule([task_with_nones])
    assert len(schedule_res["ranked_tasks"]) == 1

def test_edge_case_dp_rag_empty_and_unicode_tokens():
    from backend.ai.dp_rag import LocalEmbedder
    embedder = LocalEmbedder()

    vec_empty1 = embedder.encode("")
    vec_empty2 = embedder.encode("   ")
    vec_punct = embedder.encode("!@#$%^&*()-=~`")
    assert np.allclose(vec_empty1, vec_empty2)
    assert np.allclose(vec_empty1, vec_punct)
    assert np.isclose(np.linalg.norm(vec_empty1), 1.0)

    vec_jp = embedder.encode("セキュリティ と プライバシー")
    vec_ar = embedder.encode("الأمان والخصوصية في النظام")
    assert np.isclose(np.linalg.norm(vec_jp), 1.0)
    assert np.isclose(np.linalg.norm(vec_ar), 1.0)

def test_edge_case_socratic_inject_with_none_fields():
    res = client.post("/api/socratic/inject-tasks", json={
        "tasks": [
            {
                "title": None,
                "estimated_hours": None,
                "complexity": None,
                "revenue": None,
                "subtasks": None
            }
        ],
        "target": "inbox"
    })
    assert res.status_code == 200
    assert res.json()["count"] == 1

def test_edge_case_tone_guard_extreme_inputs():
    res_empty = client.post("/api/tone/analyze", json={"draft_message": ""})
    assert res_empty.status_code == 200
    assert res_empty.json()["tone_label"] == "Professional & Clear"

    res_emoji = client.post("/api/tone/analyze", json={"draft_message": "🚀 🔥 ✨ 🧠 🎉"})
    assert res_emoji.status_code == 200

    res_puncts = client.post("/api/tone/analyze", json={"draft_message": "What is this???????????????"})
    assert res_puncts.status_code == 200
    assert res_puncts.json()["friction_risk_score"] > 0.0

def test_edge_case_burnout_shap_gradient_stability():
    matrix = np.full((14, 6), 8.0, dtype=np.float32)
    res_1 = burnout_engine.compute_shap_attributions(matrix)
    res_2 = burnout_engine.compute_shap_attributions(matrix)
    assert res_1["risk_score"] == res_2["risk_score"]
    assert res_1["warning_level"] == res_2["warning_level"]

def test_edge_case_dp_rag_top_k_zero_and_empty():
    res_zero = dp_rag_pipeline.exponential_mechanism_retrieval(
        query="privacy",
        chunks=[],
        epsilon=1.0,
        top_k=0
    )
    assert res_zero["results"] == []
    assert res_zero["privacy_stats"]["epsilon"] == 1.0

    sample_chunks = [
        {"document_id": 1, "document_title": "Doc", "chunk_index": 0, "content": "Text", "embedding": np.zeros(384, dtype=np.float32), "is_nda": 0}
    ]
    res_zero_k = dp_rag_pipeline.exponential_mechanism_retrieval(
        query="privacy",
        chunks=sample_chunks,
        epsilon=1.0,
        top_k=0
    )
    assert res_zero_k["results"] == []

def test_edge_case_spa_catchall_fallback():
    res_finance = client.get("/finance")
    assert res_finance.status_code == 200
    res_settings = client.get("/settings")
    assert res_settings.status_code == 200
    res_random = client.get("/some/deep/spa/route")
    assert res_random.status_code == 200

def test_edge_case_client_deletion_nullifies_task_client_id():
    c_res = client.post("/api/finance/clients", json={
        "name": "Cascade Client",
        "company": "Cascade Ltd",
        "email": "cascade@example.com"
    })
    assert c_res.status_code == 200
    client_id = c_res.json()["client_id"]

    t_res = client.post("/api/tasks", json={
        "title": "Deliverable for Cascade",
        "client_id": client_id,
        "status": "scheduled"
    })
    assert t_res.status_code == 200
    task_id = t_res.json()["id"]

    del_c = client.delete(f"/api/finance/clients/{client_id}")
    assert del_c.status_code == 200

    tasks_res = client.get("/api/tasks")
    task_found = next((t for t in tasks_res.json() if t["id"] == task_id), None)
    assert task_found is not None
    assert task_found["client_id"] is None

def test_edge_case_burnout_shap_no_grad_leak():
    matrix = np.full((14, 6), 7.5, dtype=np.float32)
    burnout_engine.compute_shap_attributions(matrix)
    for p in burnout_engine.model.parameters():
        assert p.grad is None

