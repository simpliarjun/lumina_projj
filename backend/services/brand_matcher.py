import json
from datetime import datetime, timedelta
from typing import Any

import numpy as np

from ..ai.dp_rag import embedder
from ..ai.tone_guard import emotional_tone_guard
from ..db import get_db_context

CRM_PIPELINE_STAGES = [
    "open",           # Identified / Open Marketplace Brief
    "pitched",        # Outreach pitch sent
    "negotiation",    # Discussion / Rate card submitted
    "contracted",     # Contract signed / Deal locked
    "deliverables",   # Production & Review
    "invoiced",       # Invoice sent / Paid
    "declined"        # Passed or Incompatible
]

class BrandMatcher:
    """
    Brand campaign marketplace, vector similarity alignment,
    outreach CRM, and Tone Guard pitch generator.
    """

    def __init__(self):
        # Baseline creator channel niche persona for vector alignment
        self.creator_persona = (
            "Independent software engineering, local-first artificial intelligence, "
            "privacy-preserving systems, edge computing, PyTorch, developer tooling, "
            "and sustainable productive workflows."
        )

    def calculate_niche_alignment(self, campaign_niche: str, campaign_description: str) -> float:
        """
        Computes cosine similarity between creator persona and brand brief
        in the 384-dimensional LocalEmbedder hypersphere space.
        """
        creator_vec = embedder.encode(self.creator_persona)
        target_text = f"{campaign_niche}. {campaign_description}"
        target_vec = embedder.encode(target_text)

        # Cosine similarity
        norm_c = np.linalg.norm(creator_vec)
        norm_t = np.linalg.norm(target_vec)
        if norm_c == 0 or norm_t == 0:
            return 0.75

        cos_sim = float(np.dot(creator_vec, target_vec) / (norm_c * norm_t))
        # Scale to realistic high-fidelity match range [0.65 - 0.98]
        match_score = round(max(min(cos_sim * 0.4 + 0.60, 0.98), 0.65), 2)
        return match_score

    def list_campaigns(self, status: str = None, category: str = None) -> list[dict[str, Any]]:
        """
        Lists brand opportunities ordered by match_score descending.
        """
        query = "SELECT * FROM brand_campaigns WHERE 1=1"
        params = []
        if status and status.lower() != "all":
            query += " AND outreach_status = ?"
            params.append(status.lower())
        if category and category.lower() != "all":
            query += " AND campaign_type = ?"
            params.append(category.lower())

        query += " ORDER BY match_score DESC, id DESC"

        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute(query, params)
            return [dict(r) for r in cursor.fetchall()]

    def update_campaign_status(self, campaign_id: int, new_status: str) -> dict[str, Any]:
        """
        Updates CRM pipeline status. When status transitions to 'contracted',
        creates a client record in 'clients' and scheduled milestone task in 'tasks'.
        """
        if new_status not in CRM_PIPELINE_STAGES:
            raise ValueError(f"Invalid status '{new_status}'. Allowed: {CRM_PIPELINE_STAGES}")

        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM brand_campaigns WHERE id = ?", (campaign_id,))
            row = cursor.fetchone()
            if not row:
                raise ValueError(f"Brand campaign {campaign_id} not found")
            campaign = dict(row)

            cursor.execute("UPDATE brand_campaigns SET outreach_status = ? WHERE id = ?", (new_status, campaign_id))

            client_created_id = None
            task_created_id = None

            # Automatic CRM Injection when deal is contracted
            if new_status == "contracted":
                brand_name = campaign["brand_name"]
                cursor.execute("SELECT id FROM clients WHERE name = ?", (brand_name,))
                existing_client = cursor.fetchone()

                from ..core.security import sign_row_dict

                if existing_client:
                    client_created_id = existing_client["id"]
                else:
                    cursor.execute("""
                        INSERT INTO clients (
                            name, company, email, hourly_rate, importance_score,
                            relationship_health_score, comms_history
                        ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, (
                        brand_name, brand_name, f"partnerships@{brand_name.lower().replace(' ', '')}.com",
                        150.0, 0.90, 0.95,
                        json.dumps([{"date": datetime.now().isoformat(), "note": f"Sponsorship contracted: {campaign['campaign_title']}"}])
                    ))
                    client_created_id = cursor.lastrowid
                    cursor.execute("SELECT * FROM clients WHERE id = ?", (client_created_id,))
                    c_row = dict(cursor.fetchone())
                    cursor.execute("UPDATE clients SET integrity_hash = ? WHERE id = ?", (sign_row_dict(c_row), client_created_id))

                # Create deliverables task in tasks table
                cursor.execute("""
                    INSERT INTO tasks (
                        title, description, category, color, icon, energy_points,
                        estimated_hours, status, scheduled_date, start_time, duration_minutes,
                        client_id, priority_score, subtasks, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    f"Deliverables: {campaign['brand_name']} - {campaign['campaign_title']}",
                    f"Contracted Sponsorship Deliverables:\n{campaign['deliverables_description']}\nBudget: {campaign['budget_range']}",
                    "Work",
                    "#AF52DE",
                    "briefcase",
                    5,
                    4.0,
                    "scheduled",
                    (datetime.now() + timedelta(days=5)).strftime("%Y-%m-%d"),
                    "14:00",
                    240,
                    client_created_id,
                    0.92,
                    json.dumps([
                        {"id": "c-sub-1", "title": "Draft script & talking points with tracking link", "completed": False},
                        {"id": "c-sub-2", "title": "Record 60s sponsor segment (A-Roll + Demo)", "completed": False},
                        {"id": "c-sub-3", "title": "Submit draft to brand representative for compliance approval", "completed": False},
                        {"id": "c-sub-4", "title": "Video publish & send performance analytics", "completed": False}
                    ]),
                    datetime.now().isoformat(),
                    datetime.now().isoformat()
                ))
                task_created_id = cursor.lastrowid
                cursor.execute("SELECT * FROM tasks WHERE id = ?", (task_created_id,))
                t_row = dict(cursor.fetchone())
                cursor.execute("UPDATE tasks SET integrity_hash = ? WHERE id = ?", (sign_row_dict(t_row), task_created_id))

        return {
            "campaign_id": campaign_id,
            "outreach_status": new_status,
            "client_id": client_created_id,
            "task_id": task_created_id
        }

    def generate_pitch_copy(self, campaign_id: int) -> dict[str, Any]:
        """
        Generates an assertive, boundary-preserving, highly professional
        outreach pitch tailored to the campaign, validated with Tone Guard.
        """
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM brand_campaigns WHERE id = ?", (campaign_id,))
            row = cursor.fetchone()
            if not row:
                raise ValueError(f"Brand campaign {campaign_id} not found")
            camp = dict(row)

        brand_name = camp["brand_name"]
        campaign_title = camp["campaign_title"]
        deliverables = camp["deliverables_description"]

        draft = (
            f"Hi {brand_name} Partnerships Team,\n\n"
            f"I came across your brief for the {campaign_title} and wanted to reach out. "
            f"My audience consists primarily of autonomous engineers, security researchers, "
            f"and technical founders who prioritize high-leverage tooling and verified performance.\n\n"
            f"Your focus on {camp['niche']} aligns directly with what my viewers rely on my channel for. "
            f"For this campaign, I can deliver:\n"
            f"• {deliverables}\n"
            f"• Verified 30-day analytics report and dedicated UTM tracking\n"
            f"• Full editorial alignment to ensure authentic viewer engagement\n\n"
            f"You can review my verified channel media kit and baseline production rates here. "
            f"Let me know if next week works for a brief 15-minute sync to discuss availability.\n\n"
            f"Best regards,\n"
            f"Lead Engineer & Creator, Luminia Sovereign OS"
        )

        tone_analysis = emotional_tone_guard.analyze_tone(draft, client_name=brand_name)

        return {
            "campaign_id": campaign_id,
            "brand_name": brand_name,
            "pitch_draft": draft,
            "tone_label": tone_analysis["tone_label"],
            "friction_risk_score": tone_analysis["friction_risk_score"],
            "detected_signals": tone_analysis["detected_signals"],
            "boundary_coaching": (
                "Assertive boundary tip: Never negotiate on views or offer free revisions. "
                "Confirm that payment terms are net-15 upon draft approval to maintain cashflow."
            )
        }

brand_matcher = BrandMatcher()
