import json
from datetime import datetime, timedelta
from typing import Any

from .burnout_engine import burnout_engine
from ..db import get_db_context

FORMAT_STRAIN_MAP = {
    "short": {"ep": 2, "label": "Low Strain (1-3 EP)", "desc": "Short-form tactical breakdown, screencast or Q&A"},
    "community": {"ep": 3, "label": "Low Strain (1-3 EP)", "desc": "Community answer session or reaction clip"},
    "review": {"ep": 4, "label": "Medium Strain (4-6 EP)", "desc": "Single-location talking head or product review"},
    "long_form": {"ep": 5, "label": "Medium Strain (4-6 EP)", "desc": "Structured architectural deep dive or curated roundup"},
    "essay": {"ep": 8, "label": "High Strain (7-10 EP)", "desc": "Multi-scene narrative essay, cinematic documentary"},
    "investigative": {"ep": 9, "label": "High Strain (7-10 EP)", "desc": "Multi-guest investigative case study"}
}

class CreatorIdeator:
    """
    Cognitive-aware content ideation and hook generation engine.
    Integrates with Bi-LSTM BurnoutEngine to pace creative output.
    """

    def __init__(self):
        pass

    def get_cognitive_pacing_state(self) -> dict[str, Any]:
        """
        Queries real-time capacity assessment from the Bi-LSTM burnout engine.
        """
        assessment = burnout_engine.assess_capacity()
        risk_score = assessment.get("risk_score", 0.0)
        warning_level = assessment.get("warning_level", "normal")

        is_protective = warning_level in ("warning", "alert") or risk_score >= 0.50
        recommended_max_ep = 3 if warning_level == "alert" else 6 if warning_level == "warning" else 10

        pacing_message = (
            "Capacity Load is balanced. High-production narrative formats are fully available."
            if not is_protective else
            f"Capacity Load is {warning_level.upper()} ({risk_score:.2f}). "
            "High-strain formats are locked or deprioritized to preserve cognitive endurance."
        )

        return {
            "risk_score": risk_score,
            "warning_level": warning_level,
            "is_protective_active": is_protective,
            "recommended_max_ep": recommended_max_ep,
            "pacing_message": pacing_message
        }

    def generate_ideas(self, topic_seed: str = "", preferred_format: str = None) -> dict[str, Any]:
        """
        Generates cognitive-aware content concepts filtered by current capacity load.
        """
        pacing = self.get_cognitive_pacing_state()
        seed = (topic_seed or "").strip() or "Sovereign Engineering & AI Architecture"

        candidates = [
            {
                "title": f"The 60-Second Setup: {seed}",
                "format_type": "short",
                "energy_points": 2,
                "hooks": self._generate_hooks(seed, "short"),
                "titles": self._generate_titles(seed, "short"),
                "outline": "A-Roll: Immediate demonstration in first 3 seconds.\nB-Roll: Command execution on screen.\nProof: Result verification.\nCTA: Save this terminal command."
            },
            {
                "title": f"Community Q&A: Solving the Hardest Problem in {seed}",
                "format_type": "community",
                "energy_points": 3,
                "hooks": self._generate_hooks(seed, "community"),
                "titles": self._generate_titles(seed, "community"),
                "outline": "A-Roll: Read viewer question verbatim.\nB-Roll: Architecture diagram on whiteboard.\nProof: Personal failure case study.\nCTA: Leave your scenario below."
            },
            {
                "title": f"A Practical Guide to {seed} (Without Over-Engineering)",
                "format_type": "long_form",
                "energy_points": 5,
                "hooks": self._generate_hooks(seed, "long_form"),
                "titles": self._generate_titles(seed, "long_form"),
                "outline": "A-Roll: Hook addressing common design trap.\nB-Roll: Clean system walkthrough in IDE.\nProof: Local benchmark metrics.\nCTA: Clone repository link in description."
            },
            {
                "title": f"The Death of Cloud Dependency: Deep Dive into {seed}",
                "format_type": "essay",
                "energy_points": 8,
                "hooks": self._generate_hooks(seed, "essay"),
                "titles": self._generate_titles(seed, "essay"),
                "outline": "A-Roll: Philosophical dilemma of rented infrastructure.\nB-Roll: High-production B-roll montage & hardware close-ups.\nProof: Historical economic modeling.\nCTA: Join the sovereign developer movement."
            }
        ]

        processed_ideas = []
        for c in candidates:
            strain_info = FORMAT_STRAIN_MAP.get(c["format_type"], {"ep": 3, "label": "Low Strain"})
            is_locked = pacing["is_protective_active"] and c["energy_points"] > pacing["recommended_max_ep"]

            processed_ideas.append({
                "title": c["title"],
                "format_type": c["format_type"],
                "energy_points": c["energy_points"],
                "strain_label": strain_info["label"],
                "is_locked": is_locked,
                "lock_reason": (
                    f"Suppressed by Burnout Pacing: requires {c['energy_points']} EP (max safe: {pacing['recommended_max_ep']} EP)."
                    if is_locked else None
                ),
                "hook_variations": c["hooks"],
                "title_variations": c["titles"],
                "narrative_outline": c["outline"],
                "status": "backlog"
            })

        # If protective filtering is active, sort so low EP ideas come first
        processed_ideas.sort(key=lambda x: (x["is_locked"], x["energy_points"]))

        return {
            "pacing": pacing,
            "seed_topic": seed,
            "ideas": processed_ideas
        }

    def _generate_hooks(self, topic: str, format_type: str) -> list[dict[str, str]]:
        """
        Generates 3 distinct 3-second hook variations:
        Negative Visualization, Curiosity Gap, Contrarian Premise.
        """
        short_topic = topic[:35]
        return [
            {
                "archetype": "Negative Visualization",
                "script": f"If you're still doing {short_topic} the default way, you're bleeding hours every single week.",
                "delivery_tip": "Look directly into lens, quick cut on the word 'bleeding'."
            },
            {
                "archetype": "Curiosity Gap",
                "script": f"There's a hidden parameter in {short_topic} that top engineers never mention on camera.",
                "delivery_tip": "Lean forward slightly, whisper pacing, cut immediately to visual proof."
            },
            {
                "archetype": "Contrarian Premise",
                "script": f"Almost everything the mainstream tutorials teach about {short_topic} is completely backwards.",
                "delivery_tip": "Firm, calm conviction. Avoid hype inflection."
            }
        ]

    def _generate_titles(self, topic: str, format_type: str) -> list[str]:
        """
        Generates 5 title variations optimized for < 55 characters and emotional curiosity.
        """
        clean_topic = topic.replace("How to", "").replace("Guide to", "").strip()
        words = clean_topic.split()
        short_seed = " ".join(words[:4]) if len(words) > 4 else clean_topic

        raw_titles = [
            f"Why {short_seed} Changes Everything",
            f"Stop Building {short_seed} Like This",
            f"The {short_seed} Architecture Secret",
            f"Mastering {short_seed} in 10 Minutes",
            f"{short_seed}: What Nobody Told You"
        ]

        # Enforce < 55 characters strictly
        final_titles = []
        for t in raw_titles:
            if len(t) > 54:
                final_titles.append(t[:51] + "...")
            else:
                final_titles.append(t)
        return final_titles

    def save_idea(self, title: str, format_type: str, energy_points: int,
                  hook_variations: list, title_variations: list,
                  narrative_outline: str, status: str = "backlog",
                  target_date: str = None) -> int:
        """
        Persists a new content idea in creator_ideas table.
        """
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO creator_ideas (
                    title, format_type, energy_points, hook_variations,
                    title_variations, narrative_outline, status, target_date, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                title, format_type, energy_points,
                json.dumps(hook_variations), json.dumps(title_variations),
                narrative_outline, status, target_date, datetime.now().isoformat()
            ))
            return cursor.lastrowid

    def inject_idea_into_timeline(self, idea_id: int, target_date: str = None) -> dict[str, Any]:
        """
        Decomposes an idea into phased tasks/milestones and inserts them
        directly into Luminia's circadian timeline (tasks table) with linked_task_id.
        """
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM creator_ideas WHERE id = ?", (idea_id,))
            row = cursor.fetchone()
            if not row:
                raise ValueError(f"Creator idea with id {idea_id} not found")
            idea = dict(row)

        date_str = target_date or idea.get("target_date") or (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
        ep = idea.get("energy_points", 3)
        est_hours = round(max(ep * 0.8, 1.0), 1)

        # Milestone subtasks
        subtasks = [
            {"id": "sub-1", "title": "A-Roll: Hook, negative visualization & problem setup", "completed": False},
            {"id": "sub-2", "title": "B-Roll: Screen capture & technical demonstrations", "completed": False},
            {"id": "sub-3", "title": "Proof: Live code execution / benchmark verification", "completed": False},
            {"id": "sub-4", "title": "CTA: Audio cleanup, thumbnail export & timeline review", "completed": False}
        ]

        from ..core.security import sign_row_dict

        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO tasks (
                    title, description, category, color, icon,
                    energy_points, estimated_hours, status, scheduled_date,
                    start_time, duration_minutes, priority_score, subtasks, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                f"Production: {idea['title']}",
                f"Format: {idea['format_type'].upper()} ({ep} EP)\n\nNarrative Breakdown:\n{idea.get('narrative_outline', '')}",
                "Work",
                "#0A84FF",
                "video",
                ep,
                est_hours,
                "scheduled",
                date_str,
                "09:30",
                int(est_hours * 60),
                0.85,
                json.dumps(subtasks),
                datetime.now().isoformat(),
                datetime.now().isoformat()
            ))
            new_task_id = cursor.lastrowid

            # Sign task for HMAC integrity
            cursor.execute("SELECT * FROM tasks WHERE id = ?", (new_task_id,))
            t_row = dict(cursor.fetchone())
            h = sign_row_dict(t_row)
            cursor.execute("UPDATE tasks SET integrity_hash = ? WHERE id = ?", (h, new_task_id))

            # Update idea with linked_task_id and status='scheduled'
            cursor.execute("""
                UPDATE creator_ideas
                SET linked_task_id = ?, status = 'scheduled', target_date = ?
                WHERE id = ?
            """, (new_task_id, date_str, idea_id))

        return {
            "success": True,
            "idea_id": idea_id,
            "task_id": new_task_id,
            "scheduled_date": date_str,
            "energy_points": ep,
            "estimated_hours": est_hours
        }

creator_ideator = CreatorIdeator()
