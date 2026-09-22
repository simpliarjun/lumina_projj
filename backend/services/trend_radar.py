import json
import math
from datetime import datetime
from typing import Any

from ..db import get_db_context

TAXONOMY_CATEGORIES = ["algorithm", "niche", "format", "monetization", "brand_spending"]

class TrendRadar:
    """
    Creator economy live radar, velocity scoring engine,
    and opportunity phase classifier.
    """

    def __init__(self):
        pass

    def calculate_velocity(self, delta_volume_72h: float, baseline_volume: float, engagement_density: float) -> float:
        """
        Calculates mathematical trend velocity score:
        Trend Velocity = (Delta Volume_72h / Baseline Volume) * ln(1 + Engagement Density)
        """
        base = max(baseline_volume, 1.0)
        ratio = max(delta_volume_72h, 0.0) / base
        density_factor = math.log(1.0 + max(engagement_density, 0.0))
        velocity = ratio * density_factor
        return round(velocity, 2)

    def classify_opportunity_phase(self, velocity_score: float) -> str:
        """
        Classifies the window of opportunity into 3 stages:
        - Early Ascent (>= 2.5): High novelty, maximum algorithmic tailwind
        - Peak Saturation (1.2 <= v < 2.5): Widespread adoption, intense competition
        - Declining Return (< 1.2): Saturated audience interest, diminishing RPM
        """
        if velocity_score >= 2.5:
            return "Early Ascent"
        elif velocity_score >= 1.2:
            return "Peak Saturation"
        else:
            return "Declining Return"

    def list_trends(self, category: str = None, phase: str = None, search: str = None) -> list[dict[str, Any]]:
        """
        Retrieves filterable trends from creator_trends table.
        """
        query = "SELECT * FROM creator_trends WHERE 1=1"
        params = []

        if category and category.lower() != "all":
            query += " AND category = ?"
            params.append(category.lower())

        if phase and phase.lower() != "all":
            query += " AND opportunity_phase = ?"
            params.append(phase)

        if search:
            query += " AND (headline LIKE ? OR summary LIKE ? OR actionable_takeaway LIKE ?)"
            term = f"%{search}%"
            params.extend([term, term, term])

        query += " ORDER BY velocity_score DESC, id DESC"

        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute(query, params)
            return [dict(r) for r in cursor.fetchall()]

    def sync_external_radar(self) -> dict[str, Any]:
        """
        Simulates syndicated air-gapped sync from YouTube Creator Insider,
        TikTok Newsroom, and developer changelogs.
        """
        syndicated = [
            {
                "headline": "YouTube Deprecating Hashtag Multi-Hop Navigation in Mobile",
                "summary": "YouTube is testing simplified topic tags in video descriptions, shifting weight to semantic transcript search rather than rigid hashtag metadata.",
                "category": "algorithm",
                "source_url": "https://creatorinsider.youtube.com/mobile-update",
                "delta_72h": 420.0,
                "baseline": 120.0,
                "engagement_density": 2.8,
                "actionable_takeaway": "Focus on natural conversational phrasing in video audio transcripts instead of stuffing 15 hashtags in the description.",
            },
            {
                "headline": "Breakout Interest in Sovereign Cloud & Local AI Micro-SaaS",
                "summary": "Engineering channels featuring self-hosted AI stacks report 3.1x higher viewer retention than generic cloud tutorials.",
                "category": "niche",
                "source_url": "https://news.ycombinator.com/item?id=sovereign",
                "delta_72h": 680.0,
                "baseline": 190.0,
                "engagement_density": 3.2,
                "actionable_takeaway": "Frame tutorial titles around 'Self-Hosted' and 'Zero Cloud' to capture high-intent developer audiences.",
            },
            {
                "headline": "Vertical Video 60s+ Format Rewarded with 2x Browse Distribution",
                "summary": "Instagram and YouTube are prioritizing 60-90s vertical reels that retain viewers past the 45-second mark over hyper-short 7s loopers.",
                "category": "format",
                "source_url": "https://creators.instagram.com/reels-benchmark",
                "delta_72h": 310.0,
                "baseline": 220.0,
                "engagement_density": 1.9,
                "actionable_takeaway": "Extend short-form scripts to 60-75 seconds with a secondary proof milestone at 0:35 to lock in higher distribution tiers.",
            },
            {
                "headline": "Enterprise Security Tools Increasing Creator In-Video Sponsorships",
                "summary": "Cybersecurity and developer infrastructure companies have doubled creator marketing budgets for Q4, targeting technical audiences with $45+ CPMs.",
                "category": "monetization",
                "source_url": "https://tubefilter.com/b2b-spending-report",
                "delta_72h": 540.0,
                "baseline": 160.0,
                "engagement_density": 2.4,
                "actionable_takeaway": "Compile your channel media kit highlighting technical audience demographics and verified watch times.",
            }
        ]

        inserted = 0
        with get_db_context() as conn:
            cursor = conn.cursor()
            for s in syndicated:
                vel = self.calculate_velocity(s["delta_72h"], s["baseline"], s["engagement_density"])
                phase = self.classify_opportunity_phase(vel)

                cursor.execute("SELECT id FROM creator_trends WHERE headline = ?", (s["headline"],))
                if not cursor.fetchone():
                    cursor.execute("""
                        INSERT INTO creator_trends (
                            headline, summary, category, source_url, velocity_score,
                            opportunity_phase, actionable_takeaway, detected_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """, (
                        s["headline"], s["summary"], s["category"], s["source_url"],
                        vel, phase, s["actionable_takeaway"], datetime.now().isoformat()
                    ))
                    inserted += 1

        return {"synced_count": len(syndicated), "new_trends_added": inserted}

    def generate_brief_from_trend(self, trend_id: int) -> dict[str, Any]:
        """
        Converts a live trend into a structured Creator Content Brief and creates
        a draft in creator_ideas.
        """
        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM creator_trends WHERE id = ?", (trend_id,))
            row = cursor.fetchone()
            if not row:
                raise ValueError(f"Trend with id {trend_id} not found")
            trend = dict(row)

        headline = trend["headline"]
        category = trend["category"]

        brief = {
            "title": f"Deep Dive: {headline}",
            "format_type": "long_form" if category in ("algorithm", "niche") else "short",
            "energy_points": 4 if category in ("algorithm", "niche") else 2,
            "hooks": [
                {
                    "archetype": "Urgency / Window of Opportunity",
                    "script": f"If you haven't noticed this major shift in {headline}, your channel is about to fall behind.",
                    "delivery_tip": "Deliver with direct eye contact, cut immediately to proof graphic."
                }
            ],
            "titles": [
                f"The Truth About {headline[:40]}",
                f"What {headline[:35]} Means For You",
                f"Stop Ignoring {headline[:40]}"
            ],
            "narrative_outline": (
                f"1. Hook: Break down the breaking update: '{headline}'.\n"
                f"2. Context: Why platforms made this change and who is affected.\n"
                f"3. Actionable Strategy: {trend['actionable_takeaway']}\n"
                f"4. Next Steps: Community Q&A."
            ),
            "status": "backlog",
            "created_at": datetime.now().isoformat()
        }

        with get_db_context() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO creator_ideas (
                    title, format_type, energy_points, hook_variations,
                    title_variations, narrative_outline, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                brief["title"], brief["format_type"], brief["energy_points"],
                json.dumps(brief["hooks"]), json.dumps(brief["titles"]),
                brief["narrative_outline"], "backlog", brief["created_at"]
            ))
            idea_id = cursor.lastrowid

        brief["idea_id"] = idea_id
        return brief

trend_radar = TrendRadar()
