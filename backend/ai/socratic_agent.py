import re
from typing import Dict, List, Any

class SocraticScopingAgent:
    """
    ALIGNAgent-inspired Socratic Project Scoping & Workflow Decomposition Agent
    (Tokoli et al. [5] & RO-4). Decomposes raw, unstructured client briefs into
    rigorous deliverables, identifies ambiguity gaps, and generates schedule-ready tasks.
    """
    def __init__(self):
        pass

    def analyze_and_decompose(self, project_brief: str) -> Dict[str, Any]:
        cleaned = project_brief.strip()
        words = len(cleaned.split())

        # 1. Diagnostic Gap Identification
        identified_gaps = []
        scope_risks = []
        
        lower_brief = cleaned.lower()
        if "auth" not in lower_brief and "login" not in lower_brief:
            identified_gaps.append("Authentication & RBAC specifications not detailed in brief.")
        if "deadline" not in lower_brief and "by " not in lower_brief:
            identified_gaps.append("No explicit milestone delivery deadline provided by client.")
            scope_risks.append("Unbounded deadline risk — contract should stipulate milestone acceptance windows.")
        if "test" not in lower_brief and "qa" not in lower_brief:
            identified_gaps.append("Testing & staging acceptance criteria not defined.")
        if "api" in lower_brief and "rate" not in lower_brief:
            identified_gaps.append("External third-party API rate limits and webhook retries unmentioned.")
        if "design" in lower_brief or "ui" in lower_brief or "figma" in lower_brief:
            if "responsive" not in lower_brief and "mobile" not in lower_brief:
                identified_gaps.append("Viewport support constraints (mobile vs desktop only) unspecified.")

        if not identified_gaps:
            identified_gaps.append("Data migration and staging deployment rollback protocols unspecified.")

        # 2. Derive Complexity & Domain
        if any(w in lower_brief for w in ["ml", "ai", "telemetry", "lstm", "rag", "security", "fintech"]):
            domain = "Applied AI / Security & Systems"
            complexity = 4
            base_hours = 24.0
        elif any(w in lower_brief for w in ["dashboard", "frontend", "react", "ui", "ux", "design"]):
            domain = "Full-Stack Web / Interface Engineering"
            complexity = 3
            base_hours = 16.0
        else:
            domain = "Independent Client Deliverable"
            complexity = 2
            base_hours = 10.0

        # 3. Socratic Diagnostic Questions
        socratic_questions = [
            f"What is the client's concrete acceptance test for the initial milestone?",
            f"Are there existing non-disclosure agreements (NDAs) that prohibit transmitting client assets to public cloud models?",
            f"What is the agreed hourly overage rate if client revision rounds exceed two iterations?"
        ]

        # 4. Structured Deliverable Decompositions
        title_slug = " ".join(cleaned.split()[:5]).capitalize()
        if not title_slug:
            title_slug = "Client Project Sprint"

        decomposed_tasks = [
            {
                "title": f"Phase 1: Architecture & Scope Alignment - {title_slug}",
                "category": "Work",
                "color": "#FF7A65",
                "estimated_hours": 2.5,
                "energy_points": 2,
                "complexity": 2,
                "subtasks": [
                    {"id": 1, "title": "Draft technical requirements specification", "completed": False},
                    {"id": 2, "title": "Confirm API keys and staging credentials", "completed": False},
                    {"id": 3, "title": "Obtain written sign-off on acceptance criteria", "completed": False}
                ]
            },
            {
                "title": f"Phase 2: Core Engineering Implementation - {title_slug}",
                "category": "Code",
                "color": "#4AA8FF",
                "estimated_hours": 8.0,
                "energy_points": 4,
                "complexity": complexity,
                "subtasks": [
                    {"id": 1, "title": "Scaffold component structure and local schemas", "completed": False},
                    {"id": 2, "title": "Implement core async logic and error boundary", "completed": False},
                    {"id": 3, "title": "Perform local smoke and security verification", "completed": False}
                ]
            },
            {
                "title": f"Phase 3: QA Review & Milestone Delivery - {title_slug}",
                "category": "Work",
                "color": "#67D5B5",
                "estimated_hours": 3.0,
                "energy_points": 2,
                "complexity": 2,
                "subtasks": [
                    {"id": 1, "title": "Record walkthrough demo video for client", "completed": False},
                    {"id": 2, "title": "Prepare delivery documentation and invoice package", "completed": False}
                ]
            }
        ]

        return {
            "project_title": title_slug,
            "domain": domain,
            "estimated_complexity_score": complexity,
            "total_estimated_hours": sum(t["estimated_hours"] for t in decomposed_tasks),
            "identified_gaps": identified_gaps,
            "scope_creep_risks": scope_risks if scope_risks else ["Client request has high cohesion with low identified risk."],
            "socratic_inquiries": socratic_questions,
            "decomposed_tasks": decomposed_tasks,
            "socratic_summary": (
                f"Socratic analysis decomposed your brief into {len(decomposed_tasks)} phased milestones "
                f"totalling ~{sum(t['estimated_hours'] for t in decomposed_tasks):.1f} hours. "
                f"{len(identified_gaps)} specification gaps were flagged to safeguard against unpaid scope expansion."
            )
        }

socratic_agent = SocraticScopingAgent()
