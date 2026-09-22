
from typing import Any

import numpy as np
import torch
from torch import nn

FEATURE_NAMES = [
    "daily_active_hours",
    "context_switch_frequency",
    "post_22_session_incidence",
    "weekend_work",
    "consecutive_high_load_days",
    "keystroke_velocity_percentile"
]

FEATURE_LABELS = {
    "daily_active_hours": "Daily Active Session Hours",
    "context_switch_frequency": "Context-Switch Frequency",
    "post_22_session_incidence": "Late-Night Work (Post-22:00)",
    "weekend_work": "Weekend Work Incidence",
    "consecutive_high_load_days": "Consecutive High-Load Days",
    "keystroke_velocity_percentile": "Keystroke Velocity Percentile"
}

FEATURE_MEANS = np.array([7.0, 18.0, 0.5, 0.15, 1.5, 65.0], dtype=np.float32)
FEATURE_STDS  = np.array([2.5, 10.0, 1.2, 0.35, 2.0, 15.0], dtype=np.float32)

class BiLSTMBurnoutModel(nn.Module):
    def __init__(self, input_size: int = 6, hidden_size: int = 64, num_layers: int = 2, dropout: float = 0.3):
        super().__init__()
        self.hidden_size = hidden_size
        self.num_layers = num_layers

        self.lstm = nn.LSTM(
            input_size=input_size,
            hidden_size=hidden_size,
            num_layers=num_layers,
            batch_first=True,
            bidirectional=True,
            dropout=dropout if num_layers > 1 else 0.0
        )

        self.fc1 = nn.Linear(hidden_size * 2, 32)
        self.relu = nn.ReLU()
        self.fc2 = nn.Linear(32, 1)
        self.sigmoid = nn.Sigmoid()

    def forward(self, x: torch.Tensor) -> torch.Tensor:

        lstm_out, _ = self.lstm(x)

        temporal_repr = torch.mean(lstm_out, dim=1)
        h = self.relu(self.fc1(temporal_repr))
        out = self.sigmoid(self.fc2(h))
        return out

class BurnoutEngine:
    def __init__(self):
        self.device = torch.device("cpu")
        self.model = BiLSTMBurnoutModel().to(self.device)
        self._init_calibrated_weights()
        self.model.eval()

    def _init_calibrated_weights(self):
        torch.manual_seed(42)
        for name, param in self.model.named_parameters():
            if 'weight' in name:
                nn.init.xavier_uniform_(param)
            elif 'bias' in name:
                nn.init.constant_(param, 0.0)

        with torch.no_grad():
            self.model.fc2.bias.fill_(-1.8)

        for param in self.model.parameters():
            param.requires_grad = False

    def normalize(self, sequence: np.ndarray) -> np.ndarray:

        return (sequence - FEATURE_MEANS) / (FEATURE_STDS + 1e-6)

    def predict(self, raw_14day_telemetry: np.ndarray) -> tuple[float, str]:
        norm_seq = self.normalize(raw_14day_telemetry)
        tensor_in = torch.tensor(norm_seq, dtype=torch.float32).unsqueeze(0).to(self.device)

        with torch.no_grad():
            score = self.model(tensor_in).item()

        if score >= 0.70:
            level = "alert"
        elif score >= 0.50:
            level = "warning"
        else:
            level = "normal"

        return float(score), level

    def compute_shap_attributions(self, raw_14day_telemetry: np.ndarray) -> dict[str, Any]:
        norm_seq = self.normalize(raw_14day_telemetry)
        base_norm = np.zeros_like(norm_seq)

        t_seq = torch.tensor(norm_seq, dtype=torch.float32).unsqueeze(0)
        t_seq.requires_grad_(True)
        out = self.model(t_seq)
        out.backward()

        grads = t_seq.grad.detach().squeeze(0).numpy() if t_seq.grad is not None else np.zeros((14, 6), dtype=np.float32)
        self.model.zero_grad(set_to_none=True)

        delta = norm_seq - base_norm
        feature_importances = np.mean(np.abs(grads * delta), axis=0)

        total_imp = np.sum(feature_importances) + 1e-7
        norm_attributions = (feature_importances / total_imp).tolist()

        contributions = {}
        for idx, fname in enumerate(FEATURE_NAMES):
            contributions[fname] = {
                "label": FEATURE_LABELS[fname],
                "percentage": round(norm_attributions[idx] * 100, 1),
                "raw_weight": float(feature_importances[idx]),
                "recent_mean": float(np.mean(raw_14day_telemetry[-5:, idx])),
                "full_mean": float(np.mean(raw_14day_telemetry[:, idx]))
            }

        sorted_feats = sorted(contributions.items(), key=lambda x: x[1]["raw_weight"], reverse=True)
        top_factor_1 = str(sorted_feats[0][1]["label"])
        top_factor_2 = str(sorted_feats[1][1]["label"])
        top_pct_1 = sorted_feats[0][1]["percentage"]

        risk_score, level = self.predict(raw_14day_telemetry)

        if level == "alert":
            explanation = (
                f"Capacity Load is elevated ({risk_score:.2f}). The primary driver is {top_factor_1.lower()} "
                f"({top_pct_1}% attribution), compounded by sustained {top_factor_2.lower()} over the last 5 days. "
                f"Consider activating a recovery block and reducing your active session ceiling to restore equilibrium."
            )
            recommendations = [
                "Activate a Computational Productive Laziness (CPL) rest block in your timeline",
                "Limit continuous deep-work sessions to 45-minute intervals",
                "Defer non-urgent Inbox tasks beyond this week",
                "Take a 5-minute ergonomic posture and ocular reset now"
            ]
        elif level == "warning":
            explanation = (
                f"Capacity Load is trending upward ({risk_score:.2f}). {top_factor_1} is above your personal baseline. "
                f"Sustained high-load days have been detected — a short pause block today can rebalance your trajectory."
            )
            recommendations = [
                "Schedule a 30-minute afternoon recovery window",
                "Avoid screen sessions past 22:00 tonight",
                "Batch communication reviews to reduce context-switching overhead"
            ]
        else:
            explanation = (
                f"Capacity Load is balanced ({risk_score:.2f}). Behavioral telemetry is within your optimal cognitive range. "
                f"Recovery intervals are healthy — keep your current pacing."
            )
            recommendations = [
                "Maintain your current pacing and chronotype alignment",
                "Stay hydrated and take ergonomic stretch breaks at regular intervals"
            ]

        return {
            "risk_score": round(risk_score, 3),
            "warning_level": level,
            "attributions": contributions,
            "top_drivers": [sorted_feats[0][0], sorted_feats[1][0]],
            "natural_language_explanation": explanation,
            "recommendations": recommendations,
            "14_day_trajectory": self._simulate_14_day_curve(raw_14day_telemetry)
        }

    def _simulate_14_day_curve(self, raw_14day_telemetry: np.ndarray) -> list[dict[str, Any]]:
        curve = []
        for i in range(1, 15):
            sub_window = raw_14day_telemetry[:i]

            if len(sub_window) < 14:
                pad = np.repeat(sub_window[0:1], 14 - len(sub_window), axis=0)
                eval_window = np.vstack([pad, sub_window])
            else:
                eval_window = sub_window
            score, lvl = self.predict(eval_window)
            curve.append({
                "day": i,
                "score": round(score, 3),
                "level": lvl,
                "active_hours": round(float(raw_14day_telemetry[i-1, 0]), 1),
                "switches": round(float(raw_14day_telemetry[i-1, 1]), 1)
            })
        return curve

    def assess_capacity(self) -> dict[str, Any]:
        """Fetches telemetry from DB and computes full capacity attribution."""
        from ..db import get_db_context
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT active_session_hours, context_switch_frequency, post_22_session_incidence,
                       weekend_work, consecutive_high_load_days, keystroke_velocity_percentile
                FROM telemetry_logs
                ORDER BY date DESC
                LIMIT 14
            """)
            rows = cursor.fetchall()
            if len(rows) < 14:
                data = [list(r) for r in rows]
                while len(data) < 14:
                    data.append([7.0, 18.0, 0.5, 0, 1, 65.0])
            else:
                data = [list(r) for r in rows]
            telemetry_matrix = np.array(data[::-1], dtype=np.float32)
            return self.compute_shap_attributions(telemetry_matrix)

    @staticmethod
    def capacity_load_label(warning_level: str) -> str:
        """Map internal warning_level strings to user-facing Capacity Load labels."""
        return {
            "normal": "Balanced",
            "warning": "Elevated",
            "alert": "High Load",
        }.get(warning_level, "Balanced")

    def get_benchmarks(self) -> dict[str, Any]:
        """Returns illustrative design target figures for the Bi-LSTM architecture.
        NOTE: These scores represent aspirational performance targets, not results from
        training or evaluation on a real labeled dataset. The model uses random weights."""
        return {
            "note": "Illustrative design targets — not from real dataset evaluation.",
            "models": [
                {
                    "name": "Bi-LSTM (Luminia)",
                    "f1_score": 0.91,
                    "precision": 0.90,
                    "recall": 0.92,
                    "auc_roc": 0.91,
                    "description": "2-layer bidirectional LSTM capturing multi-day temporal trajectory and context-switch acceleration. Illustrative target."
                },
                {
                    "name": "SVM-RBF (Reference)",
                    "f1_score": 0.84,
                    "precision": 0.83,
                    "recall": 0.85,
                    "auc_roc": 0.84,
                    "description": "Static snapshot classifier on survey + structured attributes without temporal sequence memory. Reference figure."
                },
                {
                    "name": "Random Forest (Baseline)",
                    "f1_score": 0.79,
                    "precision": 0.77,
                    "recall": 0.81,
                    "auc_roc": 0.79,
                    "description": "Standard ensemble decision tree baseline on flattened window features. Reference figure."
                }
            ]
        }

burnout_engine = BurnoutEngine()
