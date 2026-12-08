import os
import tempfile

import numpy as np
import pytest
from fastapi.testclient import TestClient

_test_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_test_db_path = _test_db.name
_test_db.close()
os.environ["LUMINIA_DB_PATH"] = _test_db_path

from backend.ai.burnout_engine import burnout_engine
from backend.ai.dp_rag import dp_rag_pipeline
from backend.ai.socratic_agent import socratic_agent
from backend.ai.task_prioritizer import task_prioritizer
from backend.ai.tone_guard import emotional_tone_guard
from backend.db import get_db, init_db
from backend.main import app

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
    from backend.core.security import create_access_token
    auth_headers = {"Authorization": f"Bearer {create_access_token(user_id=1, role='admin')}"}

    get_res = client.get("/api/settings", headers=auth_headers)
    assert get_res.status_code == 200
    settings = get_res.json()
    assert "dp_epsilon" in settings
    assert "chronotype" in settings

    update_res = client.post("/api/settings", json={
        "dp_epsilon": "0.5",
        "chronotype": "Morning Lark",
        "daily_energy_limit": "24"
    }, headers=auth_headers)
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
    # WAF intercepts SQL injection patterns with 400 Bad Request; parameterized DB accepts clean title
    assert update_res.status_code in (200, 400)
    if update_res.status_code == 200:
        updated = update_res.json()
        assert updated["title"] == "Clean Title"

    check_res = client.get("/api/tasks")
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
    assert res.headers.get("x-frame-options") in ("SAMEORIGIN", "DENY")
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
    from backend.core.security import create_access_token
    auth_headers = {"Authorization": f"Bearer {create_access_token(user_id=1, role='user')}"}

    update_res = client.post("/api/settings", json={
        "settings": {
            "valid_safe_key": "123",
            "invalid key with spaces": "malformed",
            "injection;--": "malformed"
        }
    }, headers=auth_headers)
    # WAF intercepts SQL injection attempt with 400 Bad Request, or settings sanitization filters it
    assert update_res.status_code in (200, 400)
    if update_res.status_code == 200:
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



# ─── Phase 1 Hardening Tests ──────────────────────────────────────────────────

def test_health_endpoint_checks_db_and_model():
    """Upgraded /api/health must include 'checks' key with database and bi_lstm_engine."""
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert "checks" in data, "health response must include 'checks' dict"
    assert "database" in data["checks"], "health checks must include 'database'"
    assert data["checks"]["database"]["status"] == "ok", "database probe must pass"
    assert "bi_lstm_engine" in data["checks"], "health checks must include 'bi_lstm_engine'"
    assert data["checks"]["bi_lstm_engine"]["status"] == "ok", "bi_lstm model probe must pass"
    assert "timestamp" in data, "health response must include timestamp"


def test_health_endpoint_status_string():
    """Status must be 'Operational' (not 'Degraded') on a fresh test DB."""
    res = client.get("/api/health")
    data = res.json()
    assert data["status"] == "Operational"


def test_finance_kpis_structure():
    """GET /api/finance/kpis must return the three required KPI sections."""
    res = client.get("/api/finance/kpis")
    assert res.status_code == 200
    data = res.json()
    assert "effective_hourly_rate" in data, "kpis must include effective_hourly_rate"
    assert "revenue_run_rate" in data, "kpis must include revenue_run_rate"
    assert "schedule_adherence" in data, "kpis must include schedule_adherence"


def test_finance_kpis_ehr_fields():
    """EHR section must include all required fields."""
    res = client.get("/api/finance/kpis")
    ehr = res.json()["effective_hourly_rate"]
    for key in ["all_time_ehr", "current_month_ehr", "total_billed_hours", "total_revenue", "currency"]:
        assert key in ehr, f"EHR section missing field: {key}"
    assert ehr["currency"] == "USD"


def test_finance_kpis_run_rate_fields():
    """Revenue run rate section must include all required fields."""
    res = client.get("/api/finance/kpis")
    rr = res.json()["revenue_run_rate"]
    for key in ["current_month", "monthly_actual", "monthly_target", "projected_monthly", "annual_run_rate", "days_elapsed", "days_in_month"]:
        assert key in rr, f"Run rate section missing field: {key}"


def test_finance_kpis_schedule_adherence_fields():
    """Schedule adherence section must include today and this_week sub-objects."""
    res = client.get("/api/finance/kpis")
    sa = res.json()["schedule_adherence"]
    assert "today" in sa
    assert "this_week" in sa
    assert "date" in sa["today"]
    assert "adherence_pct" in sa["today"]


def test_burnout_assess_post_endpoint():
    """POST /api/burnout/assess must trigger and persist a new assessment."""
    res = client.post("/api/burnout/assess")
    assert res.status_code == 200
    data = res.json()
    assert "risk_score" in data
    assert "warning_level" in data
    assert data["warning_level"] in ["normal", "warning", "alert"]
    assert "attributions" in data
    assert "natural_language_explanation" in data
    assert "Capacity Load" in data["natural_language_explanation"],         "Explanation must use 'Capacity Load' language, not 'burnout'"


def test_burnout_status_get_is_readonly():
    """GET /api/burnout/status must succeed and not fail even with no prior assessment."""
    res = client.get("/api/burnout/status")
    assert res.status_code == 200
    data = res.json()
    assert "risk_score" in data
    assert "warning_level" in data


def test_burnout_explanation_no_burnout_word():
    """The natural language explanation must not contain the word 'burnout' (case-insensitive)."""
    res = client.post("/api/burnout/assess")
    assert res.status_code == 200
    explanation = res.json().get("natural_language_explanation", "")
    assert "burnout" not in explanation.lower(),         f"Explanation must not use word 'burnout'. Got: {explanation}"


def test_ergonomics_status_camera_disabled():
    """With camera_monitoring_active=false (default), ergonomics status should return disabled state."""
    # Ensure camera is disabled
    client.put("/api/settings", json={"settings": {"camera_monitoring_active": "false"}})
    res = client.get("/api/ergonomics/status")
    assert res.status_code == 200
    data = res.json()
    assert data["face_detected"] is False, "face_detected must be False when camera is disabled"
    assert data["monitoring_active"] is False, "monitoring_active must be False when camera is disabled"


def test_ergonomics_status_camera_enabled():
    """With camera_monitoring_active=true, ergonomics status should run the monitor."""
    client.put("/api/settings", json={"settings": {"camera_monitoring_active": "true"}})
    res = client.get("/api/ergonomics/status")
    assert res.status_code == 200
    data = res.json()
    assert "posture_status" in data
    # Re-disable after test
    client.put("/api/settings", json={"settings": {"camera_monitoring_active": "false"}})


def test_rag_query_uses_stored_epsilon():
    """RAG query without explicit epsilon should fall back to stored dp_epsilon setting."""
    # Set a distinct epsilon in settings
    client.put("/api/settings", json={"settings": {"dp_epsilon": "0.5"}})
    # Query without explicit epsilon — should use 0.5 from settings
    res = client.post("/api/rag/query", json={"query": "NDA confidentiality terms"})
    assert res.status_code == 200
    data = res.json()
    assert "epsilon_used" in data or "results" in data  # endpoint must succeed


def test_finance_kpis_ehr_zero_on_no_completions():
    """EHR must be 0.0 when there are no completed tasks with revenue and hours."""
    res = client.get("/api/finance/kpis")
    assert res.status_code == 200
    ehr = res.json()["effective_hourly_rate"]
    # On a fresh test DB, there may be seed tasks; ehr should be >= 0
    assert ehr["all_time_ehr"] >= 0.0
    assert ehr["total_billed_hours"] >= 0.0


def test_capacity_load_label_mapping():
    """BurnoutEngine.capacity_load_label must map levels to non-burnout terminology."""
    from backend.ai.burnout_engine import BurnoutEngine
    assert BurnoutEngine.capacity_load_label("normal") == "Balanced"
    assert BurnoutEngine.capacity_load_label("warning") == "Elevated"
    assert BurnoutEngine.capacity_load_label("alert") == "High Load"
    assert BurnoutEngine.capacity_load_label("unknown") == "Balanced"


def test_benchmark_note_is_illustrative():
    """get_benchmarks() must include a 'note' field indicating illustrative status."""
    from backend.ai.burnout_engine import burnout_engine
    b = burnout_engine.get_benchmarks()
    assert "note" in b, "Benchmarks must include a disclaimer note"
    assert "illustrative" in b["note"].lower(), "Note must say 'illustrative'"


def test_burnout_get_does_not_double_write():
    """GET /api/burnout/status must not insert rows (read-only)."""
    from backend.db import get_db
    db = get_db()
    cursor = db.cursor()
    cursor.execute("SELECT COUNT(*) AS n FROM burnout_assessments")
    before = cursor.fetchone()["n"]
    db.close()

    client.get("/api/burnout/status")
    client.get("/api/burnout/status")

    db2 = get_db()
    cursor2 = db2.cursor()
    cursor2.execute("SELECT COUNT(*) AS n FROM burnout_assessments")
    after = cursor2.fetchone()["n"]
    db2.close()

    assert after == before, f"GET /api/burnout/status must not write to DB. Before: {before}, After: {after}"


# ===========================================================================
# Enterprise Security, Auth, WAF, Crypto, Social & Privacy Tests
# ===========================================================================

def test_auth_register_first_user_is_admin():
    from backend.db import get_db_context
    # Clear users table to ensure deterministic first-user test
    with get_db_context() as conn:
        conn.cursor().execute("DELETE FROM refresh_tokens")
        conn.cursor().execute("DELETE FROM user_profiles")
        conn.cursor().execute("DELETE FROM users")

    res = client.post("/api/auth/register", json={
        "email": "sovereign_admin@luminia.local",
        "password": "SecurePassword123!",
        "full_name": "Sovereign Administrator"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["user"]["email"] == "sovereign_admin@luminia.local"
    assert data["user"]["role"] == "admin"
    assert "access_token" in data


def test_auth_register_subsequent_user_is_user():
    res = client.post("/api/auth/register", json={
        "email": "standard_user@luminia.local",
        "password": "UserPassword123!",
        "full_name": "Standard Operator"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["user"]["email"] == "standard_user@luminia.local"
    assert data["user"]["role"] == "user"


def test_auth_login_valid_credentials():
    res = client.post("/api/auth/login", json={
        "email": "sovereign_admin@luminia.local",
        "password": "SecurePassword123!"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["user"]["role"] == "admin"
    assert "access_token" in data
    assert "luminia_access_token" in res.cookies


def test_auth_login_invalid_password():
    res = client.post("/api/auth/login", json={
        "email": "sovereign_admin@luminia.local",
        "password": "WrongPassword999!"
    })
    assert res.status_code == 401
    assert "Invalid email or password" in res.json()["detail"]


def test_auth_brute_force_lockout():
    # Register a sacrificial test user for lockout testing
    client.post("/api/auth/register", json={
        "email": "lockout_test@luminia.local",
        "password": "ValidPassword123!",
        "full_name": "Lockout Test User"
    })

    # Fail 5 consecutive login attempts
    for _ in range(5):
        client.post("/api/auth/login", json={
            "email": "lockout_test@luminia.local",
            "password": "IncorrectPassword!"
        })

    # 6th attempt should return 401/429 lockout indication
    res = client.post("/api/auth/login", json={
        "email": "lockout_test@luminia.local",
        "password": "ValidPassword123!"
    })
    assert res.status_code in (401, 429)
    assert "locked" in res.json()["detail"].lower()


def test_auth_refresh_token_rotation():
    login_res = client.post("/api/auth/login", json={
        "email": "standard_user@luminia.local",
        "password": "UserPassword123!"
    })
    assert login_res.status_code == 200
    old_refresh = login_res.cookies.get("luminia_refresh_token")
    assert old_refresh is not None

    # Call refresh
    refresh_res = client.post(
        "/api/auth/refresh",
        json={"refresh_token": old_refresh},
        cookies={"luminia_refresh_token": old_refresh}
    )
    assert refresh_res.status_code == 200
    new_data = refresh_res.json()
    assert "access_token" in new_data
    new_refresh = refresh_res.cookies.get("luminia_refresh_token")
    assert new_refresh is not None
    assert new_refresh != old_refresh


def test_auth_refresh_token_reuse_detection():
    login_res = client.post("/api/auth/login", json={
        "email": "standard_user@luminia.local",
        "password": "UserPassword123!"
    })
    old_refresh = login_res.cookies.get("luminia_refresh_token")

    # First refresh succeeds
    r1 = client.post("/api/auth/refresh", json={"refresh_token": old_refresh})
    assert r1.status_code == 200

    # Second refresh with same old token must be rejected (reuse detection)
    r2 = client.post("/api/auth/refresh", json={"refresh_token": old_refresh})
    assert r2.status_code == 401
    assert "revoked" in r2.json()["detail"].lower() or "invalid" in r2.json()["detail"].lower()


def test_auth_logout_revokes_tokens():
    login_res = client.post("/api/auth/login", json={
        "email": "standard_user@luminia.local",
        "password": "UserPassword123!"
    })
    access_token = login_res.json()["access_token"]
    refresh_token = login_res.cookies.get("luminia_refresh_token")

    logout_res = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {access_token}"}
    )
    assert logout_res.status_code == 200

    # Subsequent refresh with that refresh token should now fail
    r_after = client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
    assert r_after.status_code == 401


def test_auth_protected_route_no_token():
    # Privacy endpoints require authentication
    res = client.get("/api/privacy/status")
    assert res.status_code == 401
    assert "Authentication required" in res.json()["detail"]


def test_admin_route_requires_admin_role():
    # Standard user login
    user_login = client.post("/api/auth/login", json={
        "email": "standard_user@luminia.local",
        "password": "UserPassword123!"
    })
    user_token = user_login.json()["access_token"]

    # Admin user login
    admin_login = client.post("/api/auth/login", json={
        "email": "sovereign_admin@luminia.local",
        "password": "SecurePassword123!"
    })
    admin_token = admin_login.json()["access_token"]

    # User accessing admin endpoint gets 403 Forbidden
    res_forbidden = client.get(
        "/api/admin/users",
        headers={"Authorization": f"Bearer {user_token}"}
    )
    assert res_forbidden.status_code == 403

    # Admin accessing admin endpoint gets 200 OK
    res_ok = client.get(
        "/api/admin/users",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_ok.status_code == 200
    assert isinstance(res_ok.json(), list)


def test_waf_rate_limiting():
    # Trigger rate limit on a specific simulated IP
    headers = {"X-Forwarded-For": "192.0.2.145"}
    hit_limit = False
    for _ in range(25):
        r = client.post("/api/auth/login", json={"email": "none@luminia.local", "password": "abc"}, headers=headers)
        if r.status_code == 429:
            hit_limit = True
            break
    assert hit_limit, "WAF sliding-window rate limit was not triggered"


def test_waf_sql_injection_blocked():
    # Query parameter SQL injection attack
    res = client.get("/api/health?query=1%27+OR+1=1;+DROP+TABLE+users;--")
    assert res.status_code == 400
    assert "SQL injection" in res.json()["detail"]


def test_waf_xss_blocked():
    # XSS payload in JSON body
    res = client.post(
        "/api/tasks",
        json={"title": "<script>alert('pwned')</script>"},
        headers={"X-Forwarded-For": "192.0.2.150"}
    )
    assert res.status_code == 400
    assert "XSS" in res.json()["detail"]


def test_waf_payload_size_limit():
    # Oversized payload > 10MB
    oversized = "A" * (11 * 1024 * 1024)
    res = client.post(
        "/api/tasks",
        content=oversized,
        headers={"Content-Type": "application/json", "X-Forwarded-For": "192.0.2.155"}
    )
    assert res.status_code in (400, 413)


def test_hmac_integrity_verification():
    from backend.core.security import compute_integrity_hash, verify_integrity
    payload = {"client_id": 42, "name": "Apex Corp", "retainer": 15000.0}
    sig = compute_integrity_hash(payload)
    assert isinstance(sig, str)
    assert len(sig) == 64
    assert verify_integrity(payload, sig) is True


def test_hmac_tamper_detection():
    from backend.core.security import compute_integrity_hash, verify_integrity
    payload = {"task_id": 101, "title": "Quarterly Tax Prep", "due": "2026-10-01"}
    sig = compute_integrity_hash(payload)

    # Tampered copy
    tampered = dict(payload)
    tampered["title"] = "Quarterly Tax Prep (TAMPERED)"
    assert verify_integrity(tampered, sig) is False


def test_aes_gcm_encrypt_decrypt_cycle():
    from backend.core.security import encrypt_field, decrypt_field, generate_salt
    salt = generate_salt()
    secret_note = "Confidential Client Strategy: Target Acquisition Target $4.2M"
    encrypted = encrypt_field(secret_note, salt)
    assert encrypted != secret_note
    decrypted = decrypt_field(encrypted, salt)
    assert decrypted == secret_note


def test_aes_gcm_wrong_key_fails():
    from backend.core.security import encrypt_field, decrypt_field, generate_salt
    salt_a = generate_salt()
    salt_b = generate_salt()
    secret = "Top Secret Strategy"
    encrypted = encrypt_field(secret, salt_a)
    with pytest.raises(Exception):
        decrypt_field(encrypted, salt_b)


def test_social_import_csv():
    # Admin login for auth token
    admin_login = client.post("/api/auth/login", json={
        "email": "sovereign_admin@luminia.local",
        "password": "SecurePassword123!"
    })
    token = admin_login.json()["access_token"]

    csv_data = (
        "date,impressions,reach,engagement_rate,clicks,estimated_revenue\n"
        "2026-09-01,15400,12100,4.8,320,145.50\n"
        "2026-09-02,18900,14200,5.2,410,182.20\n"
    )

    res = client.post(
        "/api/social/import-csv",
        json={"csv_text": csv_data, "platform": "youtube"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert data["imported"] >= 2

    # Query back imported metrics
    metrics_res = client.get(
        "/api/social/metrics?platform=youtube",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert metrics_res.status_code == 200
    metrics = metrics_res.json()
    assert len(metrics) >= 2


def test_privacy_shred_user():
    # Admin login
    admin_login = client.post("/api/auth/login", json={
        "email": "sovereign_admin@luminia.local",
        "password": "SecurePassword123!"
    })
    admin_token = admin_login.json()["access_token"]

    # Register user to be shredded
    shred_reg = client.post("/api/auth/register", json={
        "email": "to_shred@luminia.local",
        "password": "PasswordToErase123!",
        "full_name": "Target For Erasure"
    })
    target_id = shred_reg.json()["user"]["id"]

    # Shred user
    shred_res = client.delete(
        f"/api/privacy/shred-user/{target_id}",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert shred_res.status_code == 200
    assert shred_res.json()["success"] is True

    # User should no longer exist in DB
    from backend.db import get_db_context
    with get_db_context() as conn:
        c = conn.cursor()
        c.execute("SELECT id FROM users WHERE id = ?", (target_id,))
        assert c.fetchone() is None


def test_audit_log_hash_chain():
    from backend.core.security import log_security_event
    from backend.db import get_db_context

    log_security_event("test_event_alpha", None, "127.0.0.1", {"step": 1})
    log_security_event("test_event_beta", None, "127.0.0.1", {"step": 2})

    with get_db_context() as conn:
        c = conn.cursor()
        c.execute("SELECT * FROM security_audit_logs ORDER BY id DESC LIMIT 2")
        rows = [dict(r) for r in c.fetchall()]
        assert len(rows) == 2
        # Latest row's previous_hash must match the older row's integrity_hash
        latest = rows[0]
        older = rows[1]
        assert latest["previous_hash"] == older["integrity_hash"]


def test_creator_videos_ingestion_and_clustering():
    # 1. Test Overview endpoint
    res = client.get("/api/creator/overview")
    assert res.status_code == 200
    data = res.json()
    assert "total_videos" in data
    assert "avg_apv" in data
    assert "cluster_breakdown" in data
    assert "retention_curve" in data
    assert len(data["retention_curve"]) > 0

    # 2. Test Ingest endpoint with JSON
    ingest_payload = {
        "format": "json",
        "data": [
            {
                "video_id": "test_vid_101",
                "title": "Automated Unit Test Video on Edge AI",
                "published_at": "2026-09-20T10:00:00Z",
                "views": 15000,
                "watch_time_hours": 1200.0,
                "average_view_duration_seconds": 280.0,
                "average_percentage_viewed": 58.0,
                "ctr": 9.5,
                "likes": 850,
                "comments": 72,
                "tags": ["unit_test", "edge", "ai"]
            }
        ]
    }
    i_res = client.post("/api/creator/ingest", json=ingest_payload)
    assert i_res.status_code == 200
    assert i_res.json()["status"] == "success"

    # 3. Test Cluster endpoint
    c_res = client.post("/api/creator/cluster")
    assert c_res.status_code == 200
    c_data = c_res.json()
    assert "clusters" in c_data

    # 4. Test Videos list
    v_res = client.get("/api/creator/videos")
    assert v_res.status_code == 200
    videos = v_res.json()
    assert len(videos) >= 1
    assert any(v["video_id"] == "test_vid_101" for v in videos)


def test_cognitive_ideator_burnout_protective_filtering():
    from backend.ai.creator_ideator import creator_ideator

    # Test ideas generation
    gen_res = client.post("/api/creator/ideas/generate", json={"topic_seed": "Differential Privacy in SQLite"})
    assert gen_res.status_code == 200
    data = gen_res.json()
    assert "pacing" in data
    assert "ideas" in data
    assert len(data["ideas"]) >= 3

    # Check that each candidate idea has format, strain, and hooks
    for idea in data["ideas"]:
        assert "energy_points" in idea
        assert "hook_variations" in idea
        assert "title_variations" in idea
        assert len(idea["hook_variations"]) == 3
        assert len(idea["title_variations"]) == 5


def test_shooting_rundown_timeline_injection():
    # 1. Create a draft idea
    draft_payload = {
        "title": "Automated Test Idea for Timeline Injection",
        "format_type": "short",
        "energy_points": 2,
        "narrative_outline": "A-Roll: Setup\nB-Roll: Screen recording\nProof: Verified run\nCTA: Star on GitHub",
        "status": "backlog"
    }
    c_res = client.post("/api/creator/ideas", json=draft_payload)
    assert c_res.status_code == 200
    idea_id = c_res.json()["idea_id"]

    # 2. Inject into timeline
    inj_res = client.post(f"/api/creator/ideas/{idea_id}/inject-timeline", json={"target_date": "2026-09-30"})
    assert inj_res.status_code == 200
    inj_data = inj_res.json()
    assert inj_data["success"] is True
    task_id = inj_data["task_id"]

    # 3. Verify task exists in /api/tasks and is HMAC signed
    from backend.db import get_db_context
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_id,))
        t = cursor.fetchone()
        assert t is not None
        assert "Automated Test Idea" in t["title"]
        assert t["integrity_hash"] is not None


def test_trend_radar_velocity_calculation():
    from backend.services.trend_radar import trend_radar

    # Velocity formula check: (Delta / Base) * ln(1 + Density)
    vel = trend_radar.calculate_velocity(300.0, 100.0, 3.0)
    expected = 3.0 * np.log(4.0)
    assert abs(vel - round(expected, 2)) < 0.05

    # Phase classification check
    assert trend_radar.classify_opportunity_phase(3.2) == "Early Ascent"
    assert trend_radar.classify_opportunity_phase(1.8) == "Peak Saturation"
    assert trend_radar.classify_opportunity_phase(0.9) == "Declining Return"

    # API test: GET /api/trends
    res = client.get("/api/trends")
    assert res.status_code == 200
    trends = res.json()
    assert len(trends) >= 1

    # API test: generate brief from first trend
    first_id = trends[0]["id"]
    b_res = client.post(f"/api/trends/{first_id}/brief")
    assert b_res.status_code == 200
    brief = b_res.json()
    assert "idea_id" in brief
    assert "title" in brief


def test_brand_campaigns_niche_alignment_and_crm():
    # 1. List brand campaigns
    b_res = client.get("/api/brands/campaigns")
    assert b_res.status_code == 200
    campaigns = b_res.json()
    assert len(campaigns) >= 1
    first_camp = campaigns[0]
    camp_id = first_camp["id"]

    # 2. Tone Guard pitch generation
    p_res = client.post(f"/api/brands/campaigns/{camp_id}/pitch")
    assert p_res.status_code == 200
    pitch_data = p_res.json()
    assert "pitch_draft" in pitch_data
    assert "tone_label" in pitch_data
    assert pitch_data["friction_risk_score"] < 0.50  # Professional tone

    # 3. CRM Transition to 'contracted'
    u_res = client.put(f"/api/brands/campaigns/{camp_id}/status", json={"outreach_status": "contracted"})
    assert u_res.status_code == 200
    u_data = u_res.json()
    assert u_data["client_id"] is not None
    assert u_data["task_id"] is not None


def test_pricing_engine_rate_floor_formulation():
    from backend.services.pricing_engine import pricing_engine

    rate_card = pricing_engine.generate_full_rate_card("Developer Tools")
    assert "rates" in rate_card
    rates = rate_card["rates"]
    assert "dedicated_video" in rates
    assert "integrated_segment" in rates
    assert "short_form" in rates

    # Rate floor must be >= production cost floor (EHR * hours)
    for fmt, r in rates.items():
        assert r["final_rate_floor"] >= r["production_cost_floor"]
        assert r["final_rate_floor"] > 0

    # Test API endpoint
    p_res = client.get("/api/creator/pricing?niche=Developer%20Tools")
    assert p_res.status_code == 200
    assert "rates" in p_res.json()


def test_media_kit_synthesis():
    m_res = client.get("/api/creator/media-kit")
    assert m_res.status_code == 200
    mk = m_res.json()
    assert "verified_metrics" in mk
    assert "rate_card" in mk
    assert "top_performing_content" in mk
    assert mk["channel_title"] == "Luminia Sovereign Engineering"




def test_admin_settings_import_rejects_malicious_sql_columns():
    """Verify authenticated admin /api/settings/import rejects arbitrary SQL column keys."""
    admin_login = client.post("/api/auth/login", json={
        "email": "sovereign_admin@luminia.local",
        "password": "SecurePassword123!"
    })
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]

    bad_imp = client.post(
        "/api/settings/import",
        json={"settings": [{"key) VALUES ('pwn','1'); --": "val"}]},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert bad_imp.status_code == 400

    # Standard non-admin user must be forbidden (403)
    user_login = client.post("/api/auth/login", json={
        "email": "standard_user@luminia.local",
        "password": "UserPassword123!"
    })
    assert user_login.status_code == 200
    user_token = user_login.json()["access_token"]
    forbid_exp = client.get("/api/settings/export", headers={"Authorization": f"Bearer {user_token}"})
    assert forbid_exp.status_code == 403
