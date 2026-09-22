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


class CredentialSaveRequest(BaseModel):
    platform: str = Field(..., pattern="^(youtube|instagram|twitter)$")
    api_key: str = Field(..., min_length=1, max_length=1000)


@router.post("/credentials")
def save_social_credentials(payload: CredentialSaveRequest, user: dict = Depends(get_current_user)):
    """Store social platform API credential using AES-256-GCM Field-Level Encryption."""
    from ..core.security import encrypt_field
    key_map = {"youtube": "youtube_api_key", "instagram": "instagram_access_token", "twitter": "twitter_bearer_token"}
    setting_key = key_map[payload.platform]

    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT encryption_salt FROM user_profiles WHERE user_id = ?", (user["user_id"],))
        salt_row = cursor.fetchone()
        user_salt = salt_row["encryption_salt"] if salt_row else ""

        encrypted_val = encrypt_field(payload.api_key, user_salt)
        cursor.execute("""
            INSERT INTO settings (key, value) VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value
        """, (setting_key, encrypted_val))

    return {"success": True, "platform": payload.platform, "encrypted": True}


@router.post("/sync/{platform}")
def sync_platform(platform: str, payload: SyncRequest, user: dict = Depends(get_current_user)):
    """Trigger live API fetch for a specific platform."""
    adapter = SYNC_ADAPTERS.get(platform)
    if not adapter:
        raise HTTPException(status_code=400, detail=f"Unsupported platform: {platform}")

    # Read API key from settings (decrypt if field-level encrypted)
    with get_db_context() as conn:
        cursor = conn.cursor()
        key_map = {"youtube": "youtube_api_key", "instagram": "instagram_access_token", "twitter": "twitter_bearer_token"}
        setting_key = key_map.get(platform, "")
        cursor.execute("SELECT value FROM settings WHERE key = ?", (setting_key,))
        row = cursor.fetchone()
        api_key = row["value"] if row else ""

        if api_key and ":" in api_key:
            from ..core.security import decrypt_field
            try:
                cursor.execute("SELECT encryption_salt FROM user_profiles WHERE user_id = ?", (user["user_id"],))
                salt_row = cursor.fetchone()
                user_salt = salt_row["encryption_salt"] if salt_row else ""
                api_key = decrypt_field(api_key, user_salt)
            except Exception:
                pass

    if not api_key:
        raise HTTPException(status_code=400, detail=f"No API key configured for {platform}. Add it via Settings or Credentials.")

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
    """Computed rolling analytics: MoM growth, engagement benchmarks, and multi-platform trends."""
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
        totals = dict(cursor.fetchone() or {})

        # Month-over-Month (MoM) Growth Calculation
        cursor.execute("""
            SELECT SUM(impressions) as imp, SUM(reach) as reach, AVG(engagement_rate) as eng, SUM(clicks) as clicks, SUM(estimated_revenue) as rev
            FROM social_metrics WHERE date >= date('now', '-30 days')
        """)
        curr_m = dict(cursor.fetchone() or {})

        cursor.execute("""
            SELECT SUM(impressions) as imp, SUM(reach) as reach, AVG(engagement_rate) as eng, SUM(clicks) as clicks, SUM(estimated_revenue) as rev
            FROM social_metrics WHERE date >= date('now', '-60 days') AND date < date('now', '-30 days')
        """)
        prev_m = dict(cursor.fetchone() or {})

        def calc_mom(c, p):
            c_val = float(c or 0)
            p_val = float(p or 0)
            if p_val > 0:
                return round(((c_val - p_val) / p_val) * 100, 1)
            return 0.0 if c_val == 0 else 100.0

        mom_growth = {
            "impressions_pct": calc_mom(curr_m.get("imp"), prev_m.get("imp")),
            "reach_pct": calc_mom(curr_m.get("reach"), prev_m.get("reach")),
            "engagement_pct": calc_mom(curr_m.get("eng"), prev_m.get("eng")),
            "clicks_pct": calc_mom(curr_m.get("clicks"), prev_m.get("clicks")),
            "revenue_pct": calc_mom(curr_m.get("rev"), prev_m.get("rev")),
        }

        # Multi-platform engagement benchmarks
        benchmarks = {
            "youtube": {"benchmark": 4.5, "unit": "%"},
            "instagram": {"benchmark": 5.2, "unit": "%"},
            "twitter": {"benchmark": 3.0, "unit": "%"},
            "custom": {"benchmark": 3.8, "unit": "%"},
        }

        return {
            "platforms": platforms,
            "trend_30d": trend,
            "totals": totals,
            "mom_growth": mom_growth,
            "benchmarks": benchmarks,
        }


@router.post("/feed-marketing")
def feed_metrics_to_marketing(user: dict = Depends(get_current_user)):
    """Aggregate social performance metrics and feed into Marketing Campaigns Hub."""
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT SUM(impressions) as imp, SUM(clicks) as clk, SUM(estimated_revenue) as rev
            FROM social_metrics
        """)
        agg = cursor.fetchone()
        imp = int(agg["imp"] or 0)
        clicks = int(agg["clk"] or 0)
        rev = float(agg["rev"] or 0.0)
        now = datetime.now(timezone.utc).isoformat()

        cursor.execute("SELECT id FROM marketing_campaigns WHERE campaign_name = 'Social Media Omnichannel Sync'")
        existing = cursor.fetchone()
        if existing:
            cursor.execute("""
                UPDATE marketing_campaigns
                SET impressions = ?, clicks = ?, revenue = ?, updated_at = ?
                WHERE id = ?
            """, (imp, clicks, rev, now, existing["id"]))
            c_id = existing["id"]
        else:
            cursor.execute("""
                INSERT INTO marketing_campaigns
                (campaign_name, spend, impressions, clicks, conversions, revenue, created_at, updated_at)
                VALUES ('Social Media Omnichannel Sync', 0.0, ?, ?, ?, ?, ?, ?)
            """, (imp, clicks, int(clicks * 0.05), rev, now, now))
            c_id = cursor.lastrowid

        return {
            "success": True,
            "campaign_id": c_id,
            "fed_impressions": imp,
            "fed_clicks": clicks,
            "fed_revenue": rev,
        }
