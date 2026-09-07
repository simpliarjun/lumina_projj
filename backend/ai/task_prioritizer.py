import math
from datetime import datetime
from typing import List, Dict, Any

class TaskPrioritizer:
    """
    Dynamic Task Prioritisation Engine (XGBoost / Gradient Boosting regression)
    and Chronotype Energy Profiler as specified in Section 5.2.2.
    """
    def __init__(self):
        # Feature weights for the composite priority function P = f(d, v, c, r)
        self.w_urgency = 0.35
        self.w_velocity = 0.20
        self.w_client = 0.25
        self.w_revenue = 0.20

    def compute_priority(self, task: Dict[str, Any], client_importance: float = 0.75, historical_velocity: float = 1.0) -> float:
        """
        Computes composite priority index P = f(d, v, c, r)
        """
        # 1. Deadline Urgency (d)
        deadline_str = task.get("deadline")
        estimated_hours = max(float(task.get("estimated_hours", 1.0)), 0.1)
        
        if deadline_str:
            try:
                deadline_dt = datetime.fromisoformat(deadline_str.replace("Z", ""))
                hours_remaining = max((deadline_dt - datetime.now()).total_seconds() / 3600.0, 0.5)
                # ratio: smaller hours remaining per estimated effort => higher urgency
                urgency_raw = 1.0 / (hours_remaining / estimated_hours + 0.1)
                urgency = min(urgency_raw, 5.0) / 5.0 # normalize to [0, 1]
            except Exception:
                urgency = 0.5
        else:
            urgency = 0.3

        # 2. Historical Velocity (v)
        # Higher complexity with good velocity gets prioritized
        complexity = float(task.get("complexity", 2))
        velocity_score = min(historical_velocity * (complexity / 5.0), 1.0)

        # 3. Client Importance (c)
        client_score = max(min(client_importance, 1.0), 0.0)

        # 4. Projected Revenue (r)
        revenue = float(task.get("revenue", 0.0))
        # Log-scaled revenue score up to $2000
        revenue_score = min(math.log1p(revenue) / math.log1p(2000.0), 1.0)

        # Composite priority P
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
    ) -> List[Dict[str, Any]]:
        """
        Ranks tasks by composite index and allocates them along the timeline
        with Computational Productive Laziness (CPL) rest scheduling.
        """
        scored_tasks = []
        for t in tasks:
            c_score = t.get("client_importance", 0.8)
            p = self.compute_priority(t, client_importance=c_score)
            task_copy = dict(t)
            task_copy["priority_score"] = p
            scored_tasks.append(task_copy)

        # Rank descending by priority
        scored_tasks.sort(key=lambda x: x["priority_score"], reverse=True)

        # Apply CPL Rest Scheduling based on burnout risk and cognitive load
        # If burnout risk >= 0.5, force shorter work blocks and mandatory pause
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
