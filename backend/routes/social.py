"""
Luminia Sovereign OS — Social Media Analytics Routes

Endpoints for importing, querying, and analyzing cross-platform social metrics.
"""

import json
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from ..core.security import get_current_user
from ..db import get_db_context
from ..services.social_sync import SYNC_ADAPTERS, csv_adapter, json_adapter

router = APIRouter(prefix="/api/social", tags=["social"], dependencies=[Depends(get_current_user)])


# ---------------------------------------------------------------------------
# Request Models
# ---------------------------------------------------------------------------

class CSVImportRequest(BaseModel):
    csv_text: str = Field(..., min_length=10, max_length=5_000_000)
    platform: str = Field("custom", max_length=50)


class JSONImportRequest(BaseModel):
    data: list[dict[str, Any]]
    platform: str = Field("custom", max_length=50)


class SyncRequest(BaseModel):
    handle: str = Field(..., min_length=1, max_length=100)
    date_from: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    date_to: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/metrics")
def get_social_metrics(
    platform: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    limit: int = Query(100, ge=1, le=1000),
    user: dict = Depends(get_current_user),
):
    """Query stored social metrics with optional filters."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        query = "SELECT * FROM social_metrics WHERE 1=1"
        params: list = []

        if platform:
            query += " AND platform = ?"
            params.append(platform)
        if date_from:
            query += " AND date >= ?"
            params.append(date_from)
        if date_to:
            query += " AND date <= ?"
            params.append(date_to)

        query += " ORDER BY date DESC LIMIT ?"
        params.append(limit)

        cursor.execute(query, params)
        return [dict(r) for r in cursor.fetchall()]


@router.post("/import")
def import_social_metrics(payload: JSONImportRequest, user: dict = Depends(get_current_user)):
    """Import metrics from a JSON array (air-gapped mode)."""
    normalized = json_adapter.parse_json(payload.data, payload.platform)
    inserted = 0

    with get_db_context() as conn:
        cursor = conn.cursor()
        for m in normalized:
            try:
                cursor.execute("""
                    INSERT OR REPLACE INTO social_metrics
                    (platform, handle, date, impressions, reach, engagement_rate,
                     followers, watch_time_minutes, clicks, estimated_revenue, raw_json, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    m["platform"], m["handle"], m["date"], m["impressions"], m["reach"],
                    m["engagement_rate"], m["followers"], m["watch_time_minutes"],
                    m["clicks"], m["estimated_revenue"], m["raw_json"], m["created_at"],
                ))
                inserted += 1
            except Exception:
                pass

    return {"success": True, "imported": inserted, "total": len(normalized)}


@router.post("/import-csv")
def import_csv_metrics(payload: CSVImportRequest, user: dict = Depends(get_current_user)):
    """Import metrics from CSV text (air-gapped mode)."""
    normalized = csv_adapter.parse_csv(payload.csv_text, payload.platform)
    inserted = 0

    with get_db_context() as conn:
        cursor = conn.cursor()
        for m in normalized:
            try:
                cursor.execute("""
                    INSERT OR REPLACE INTO social_metrics
                    (platform, handle, date, impressions, reach, engagement_rate,
                     followers, watch_time_minutes, clicks, estimated_revenue, raw_json, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    m["platform"], m["handle"], m["date"], m["impressions"], m["reach"],
                    m["engagement_rate"], m["followers"], m["watch_time_minutes"],
                    m["clicks"], m["estimated_revenue"], m["raw_json"], m["created_at"],
                ))
                inserted += 1
            except Exception:
                pass

    return {"success": True, "imported": inserted, "total": len(normalized)}


@router.post("/sync/{platform}")
def sync_platform(platform: str, payload: SyncRequest, user: dict = Depends(get_current_user)):
    """Trigger live API fetch for a specific platform."""
    adapter = SYNC_ADAPTERS.get(platform)
    if not adapter:
        raise HTTPException(status_code=400, detail=f"Unsupported platform: {platform}")

    # Read API key from settings
    with get_db_context() as conn:
        cursor = conn.cursor()
        key_map = {"youtube": "youtube_api_key", "instagram": "instagram_access_token", "twitter": "twitter_bearer_token"}
        setting_key = key_map.get(platform, "")
        cursor.execute("SELECT value FROM settings WHERE key = ?", (setting_key,))
        row = cursor.fetchone()
        api_key = row["value"] if row else ""

    if not api_key:
        raise HTTPException(status_code=400, detail=f"No API key configured for {platform}. Add it via Settings.")

    try:
        results = adapter.fetch(api_key, payload.handle, payload.date_from, payload.date_to)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Sync failed: {str(e)}")

    # Store results
    inserted = 0
    with get_db_context() as conn:
        cursor = conn.cursor()
        for m in results:
            try:
                cursor.execute("""
                    INSERT OR REPLACE INTO social_metrics
                    (platform, handle, date, impressions, reach, engagement_rate,
                     followers, watch_time_minutes, clicks, estimated_revenue, raw_json, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    m["platform"], m["handle"], m["date"], m["impressions"], m["reach"],
                    m["engagement_rate"], m["followers"], m["watch_time_minutes"],
                    m["clicks"], m["estimated_revenue"], m["raw_json"], m["created_at"],
                ))
                inserted += 1
            except Exception:
                pass

    return {"success": True, "platform": platform, "imported": inserted}


@router.get("/analytics")
def get_social_analytics(user: dict = Depends(get_current_user)):
    """Computed rolling analytics: growth, engagement benchmarks, top platforms."""
    with get_db_context() as conn:
        cursor = conn.cursor()

        # Per-platform summary
        cursor.execute("""
            SELECT platform,
                   COUNT(*) as data_points,
                   SUM(impressions) as total_impressions,
                   SUM(reach) as total_reach,
                   AVG(engagement_rate) as avg_engagement,
                   MAX(followers) as peak_followers,
                   SUM(clicks) as total_clicks,
                   SUM(estimated_revenue) as total_revenue,
                   SUM(watch_time_minutes) as total_watch_time
            FROM social_metrics
            GROUP BY platform
            ORDER BY total_impressions DESC
        """)
        platforms = [dict(r) for r in cursor.fetchall()]

        # Recent 30-day trend
        cursor.execute("""
            SELECT date,
                   SUM(impressions) as impressions,
                   SUM(reach) as reach,
                   AVG(engagement_rate) as engagement_rate,
                   SUM(clicks) as clicks
            FROM social_metrics
            WHERE date >= date('now', '-30 days')
            GROUP BY date
            ORDER BY date ASC
        """)
        trend = [dict(r) for r in cursor.fetchall()]

        # Overall totals
        cursor.execute("""
            SELECT SUM(impressions) as total_impressions,
                   SUM(reach) as total_reach,
                   AVG(engagement_rate) as avg_engagement,
                   SUM(clicks) as total_clicks,
                   SUM(estimated_revenue) as total_revenue
            FROM social_metrics
        """)
        totals = dict(cursor.fetchone())

        return {
            "platforms": platforms,
            "trend_30d": trend,
            "totals": totals,
        }
