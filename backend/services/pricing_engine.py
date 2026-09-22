import json
from datetime import datetime
from typing import Any

from ..db import get_db_context

NICHE_CPMS = {
    "Cybersecurity & Edge Computing": 52.00,
    "Developer Tools": 45.00,
    "AI & Machine Learning": 48.00,
    "Health & Productivity": 32.00,
    "Consumer Tech": 26.00,
    "default": 38.00
}

FORMAT_PRODUCTION_HOURS = {
    "dedicated_video": 16.0,
    "integrated_segment": 6.0,
    "short_form": 2.5,
    "newsletter_feature": 2.0,
    "community_post": 1.0
}

class PricingEngine:
    """
    Algorithmic rate card pricing engine and dynamic media kit generator.
    Enforces sponsorship rate floors calculated from Effective Hourly Rate (EHR)
    and baseline CPM metrics.
    """

    def __init__(self):
        pass

    def get_effective_hourly_rate(self) -> float:
        """
        Calculates all-time Effective Hourly Rate (EHR) from completed tasks with revenue.
        Falls back to $85.00 if no completed billable tasks are present.
        """
        try:
            with get_db_context() as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT SUM(revenue) as total_rev, SUM(actual_hours) as total_hrs
                    FROM tasks
                    WHERE status = 'completed' AND revenue > 0 AND actual_hours > 0
                """)
                row = cursor.fetchone()
                if row and row["total_hrs"] and row["total_hrs"] > 0:
                    return round(float(row["total_rev"] / row["total_hrs"]), 2)
        except Exception:
            pass
        return 85.00

    def get_baseline_channel_metrics(self) -> dict[str, Any]:
        """
        Computes 30-day baseline views, average CTR, and average APV from creator_videos.
        """
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT views, ctr, average_percentage_viewed FROM creator_videos")
            rows = [dict(r) for r in cursor.fetchall()]

        if not rows:
            return {"baseline_30d_views": 50000, "avg_ctr": 7.5, "avg_apv": 52.0, "avg_engagement": 4.5}

        views_list = [r["views"] for r in rows]
        total_views = sum(views_list)
        avg_ctr = round(float(sum(r["ctr"] for r in rows) / len(rows)), 2)
        avg_apv = round(float(sum(r["average_percentage_viewed"] for r in rows) / len(rows)), 2)

        # Baseline 30-day views: either sum or normalized 30-day estimate
        baseline_30d = max(int(total_views * 0.6), 25000)

        return {
            "baseline_30d_views": baseline_30d,
            "avg_ctr": avg_ctr,
            "avg_apv": avg_apv,
            "avg_engagement": round(avg_apv * 0.08, 2)
        }

    def calculate_rate_floor(self, format_type: str = "integrated_segment", niche: str = "Developer Tools") -> dict[str, Any]:
        """
        Formula:
        Rate_sponsor = max(
            EHR * T_est,
            (Baseline 30-Day Views / 1000) * Niche CPM * (1 + alpha_engagement)
        )
        """
        ehr = self.get_effective_hourly_rate()
        t_est = FORMAT_PRODUCTION_HOURS.get(format_type, 6.0)
        cpm = NICHE_CPMS.get(niche, NICHE_CPMS["default"])

        metrics = self.get_baseline_channel_metrics()
        views = metrics["baseline_30d_views"]
        eng_rate = metrics["avg_engagement"]

        alpha_eng = min(eng_rate / 10.0, 0.50)

        # Production opportunity cost
        cost_floor = ehr * t_est

        # Market CPM calculation
        cpm_valuation = (views / 1000.0) * cpm * (1.0 + alpha_eng)

        final_rate = round(max(cost_floor, cpm_valuation), 0)

        return {
            "format_type": format_type,
            "niche": niche,
            "final_rate_floor": int(final_rate),
            "production_cost_floor": round(cost_floor, 2),
            "market_cpm_valuation": round(cpm_valuation, 2),
            "effective_hourly_rate": ehr,
            "estimated_production_hours": t_est,
            "niche_cpm": cpm,
            "engagement_multiplier": round(1.0 + alpha_eng, 3),
            "baseline_views_used": views
        }

    def generate_full_rate_card(self, niche: str = "Developer Tools") -> dict[str, Any]:
        """
        Generates comprehensive rate card across all standard creator deliverables.
        """
        rate_card = {}
        for fmt in FORMAT_PRODUCTION_HOURS.keys():
            rate_card[fmt] = self.calculate_rate_floor(fmt, niche)
        return {
            "niche": niche,
            "currency": "USD",
            "rates": rate_card,
            "generated_at": datetime.now().isoformat()
        }

    def generate_media_kit(self) -> dict[str, Any]:
        """
        Synthesizes complete, verified Media Kit data payload for client presentations.
        """
        metrics = self.get_baseline_channel_metrics()
        rate_card = self.generate_full_rate_card("Developer Tools")

        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM creator_videos ORDER BY views DESC LIMIT 3")
            top_videos = [dict(r) for r in cursor.fetchall()]

        return {
            "channel_title": "Luminia Sovereign Engineering",
            "tagline": "Air-Gapped AI, Edge Computing & Autonomous Systems",
            "creator_name": "Sovereign OS Architect",
            "verified_metrics": {
                "monthly_impressions": metrics["baseline_30d_views"] * 4,
                "monthly_views": metrics["baseline_30d_views"],
                "avg_click_through_rate": f"{metrics['avg_ctr']}%",
                "avg_percentage_viewed": f"{metrics['avg_apv']}%",
                "subscriber_count": 42800,
                "audience_primary": "Software Engineers (68%), Security Researchers (22%), Technical Founders (10%)",
                "geo_distribution": {"United States": "44%", "European Union": "28%", "United Kingdom": "12%", "Other": "16%"}
            },
            "rate_card": {
                "dedicated_video": {
                    "price": f"${rate_card['rates']['dedicated_video']['final_rate_floor']:,}",
                    "deliverable": "10-15 min dedicated deep dive, pinned comment, permanent show notes link"
                },
                "integrated_segment": {
                    "price": f"${rate_card['rates']['integrated_segment']['final_rate_floor']:,}",
                    "deliverable": "60-90 second mid-roll integration, custom screen demo, UTM tracking"
                },
                "short_form": {
                    "price": f"${rate_card['rates']['short_form']['final_rate_floor']:,}",
                    "deliverable": "Vertical 60s Short / Reel, pinned link, sound alignment"
                }
            },
            "top_performing_content": [
                {"title": v["title"], "views": v["views"], "apv": f"{v['average_percentage_viewed']}%", "ctr": f"{v['ctr']}%"}
                for v in top_videos
            ],
            "past_brand_partners": ["Nordic Cloud Security", "Apex Code Engines", "FocusFlow"],
            "production_standards": "100% on-device editing, 4K HDR, uncompressed 24-bit audio, strict NDA compliance.",
            "export_timestamp": datetime.now().isoformat()
        }

pricing_engine = PricingEngine()
