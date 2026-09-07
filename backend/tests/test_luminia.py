import pytest
import numpy as np
from fastapi.testclient import TestClient

from backend.main import app
from backend.db import init_db, get_db
from backend.ai.burnout_engine import burnout_engine
from backend.ai.dp_rag import dp_rag_pipeline, chunk_text
from backend.ai.task_prioritizer import task_prioritizer
from backend.ai.socratic_agent import socratic_agent
from backend.ai.tone_guard import emotional_tone_guard

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_database():
    init_db()

def test_root_endpoint():
    # Test SPA index HTML is returned at /
    res_html = client.get("/")
    assert res_html.status_code == 200
    assert "html" in res_html.text.lower()

    # Test API health endpoint
    res_health = client.get("/api/health")
    assert res_health.status_code == 200
    data = res_health.json()
    assert data["status"] == "Operational"
    assert data["mode"] == "Air-Gapped Local-First"

def test_bilstm_burnout_inference():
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
    assert "synthesized_answer" in res

def test_task_prioritization():
    task = {
        "deadline": "2026-09-04T18:00:00",
        "estimated_hours": 2.0,
        "complexity": 3,
        "revenue": 350.0
    }
    p = task_prioritizer.compute_priority(task, client_importance=0.9, historical_velocity=1.0)
    assert 0.0 <= p <= 1.0

def test_socratic_agent():
    brief = "Build an offline sync architecture for fintech mobile client"
    analysis = socratic_agent.analyze_and_decompose(brief)
    assert "decomposed_tasks" in analysis
    assert len(analysis["decomposed_tasks"]) >= 3
    assert len(analysis["identified_gaps"]) >= 1

def test_tone_guard():
    tense_draft = "As per my last email, this is completely unacceptable and a waste of my time!"
    tone_result = emotional_tone_guard.analyze_tone(tense_draft, "Client X")
    assert tone_result["friction_risk_score"] > 0.4
    assert len(tone_result["detected_signals"]) >= 1
    assert "suggested_rewrite" in tone_result

def test_tasks_api_endpoints():
    # GET tasks
    res = client.get("/api/tasks")
    assert res.status_code == 200
    tasks = res.json()
    assert isinstance(tasks, list)
    assert len(tasks) > 0

    # POST create task
    new_task = {
        "title": "Unit Test Task",
        "description": "Testing CRUD",
        "category": "Code",
        "color": "#4AA8FF",
        "energy_points": 2,
        "status": "inbox"
    }
    create_res = client.post("/api/tasks", json=new_task)
    assert create_res.status_code == 200
    created = create_res.json()
    assert created["title"] == "Unit Test Task"
    task_id = created["id"]

    # Replan action
    replan_res = client.post("/api/tasks/replan", json={
        "task_id": task_id,
        "action": "complete"
    })
    assert replan_res.status_code == 200

    # DELETE task
    del_res = client.delete(f"/api/tasks/{task_id}")
    assert del_res.status_code == 200
