import math
from datetime import datetime
from typing import List, Dict, Any

class TaskPrioritizer:
    def __init__(self):

        self.w_urgency = 0.35
        self.w_velocity = 0.20
        self.w_client = 0.25
        self.w_revenue = 0.20

    def compute_priority(self, task: Dict[str, Any], client_importance: float = 0.75, historical_velocity: float = 1.0) -> float:

        deadline_str = task.get("deadline")
        try:
            estimated_hours = max(float(task.get("estimated_hours") or 1.0), 0.1)
        except (ValueError, TypeError):
            estimated_hours = 1.0

        if deadline_str:
            try:
                deadline_dt = datetime.fromisoformat(str(deadline_str).replace("Z", ""))
                hours_remaining = max((deadline_dt - datetime.now()).total_seconds() / 3600.0, 0.5)

                urgency_raw = 1.0 / (hours_remaining / estimated_hours + 0.1)
                urgency = min(urgency_raw, 5.0) / 5.0
            except Exception:
                urgency = 0.5
        else:
            urgency = 0.3

        try:
            complexity = float(task.get("complexity") or 2)
        except (ValueError, TypeError):
            complexity = 2.0
        velocity_score = min(float(historical_velocity or 1.0) * (complexity / 5.0), 1.0)

        try:
            client_score = max(min(float(client_importance if client_importance is not None else 0.75), 1.0), 0.0)
        except (ValueError, TypeError):
            client_score = 0.75

        try:
            revenue = max(float(task.get("revenue") or 0.0), 0.0)
        except (ValueError, TypeError):
            revenue = 0.0

        revenue_score = min(math.log1p(revenue) / math.log1p(2000.0), 1.0)

        p_index = (
            self.w_urgency * urgency +
            self.w_velocity * velocity_score +
            self.w_client * client_score +
            self.w_revenue * revenue_score
        )
        return round(float(p_index), 3)

    def prioritize_and_schedule(
        self,
        tasks: List[Dict[str, Any]],
        burnout_risk: float = 0.35,
        chronotype: str = "Morning Lark"
    ) -> Dict[str, Any]:

        scored_tasks = []
        for t in tasks:
            c_val = t.get("client_importance")
            c_score = float(c_val) if c_val is not None else 0.8
            p = self.compute_priority(t, client_importance=c_score)

            task_copy = dict(t)
            task_copy["priority_score"] = p
            scored_tasks.append(task_copy)

        scored_tasks.sort(key=lambda x: x["priority_score"], reverse=True)

        rest_interval = 45 if burnout_risk >= 0.5 else 90

        return {
            "ranked_tasks": scored_tasks,
            "cpl_recommendation": {
                "burnout_risk": burnout_risk,
                "max_continuous_work_mins": rest_interval,
                "pause_block_duration_mins": 25 if burnout_risk >= 0.5 else 15,
                "productive_laziness_status": "Active Protection" if burnout_risk >= 0.5 else "Optimal Flow",
                "recommended_rest_slot": "14:30 - 15:00" if "Morning" in chronotype else "17:00 - 17:30"
            }
        }

task_prioritizer = TaskPrioritizer()
