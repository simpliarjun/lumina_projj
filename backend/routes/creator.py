"""
Lumina Sovereign OS — Consolidated Creator Suite Domain Router
Combines:
  1. Creator Studio (/api/creator: YouTube analytics, ideation, pricing, media kit)
  2. Brand Collaboration Radar (/api/brands: CRM campaigns, niche alignment, tone-checked pitch)
  3. Creator Economy Trend Radar (/api/trends: syndicated feeds, content briefs)
  4. Marketing Campaigns Hub (/api/marketing: spend, conversions, ROAS, CTR)
  5. Cross-Platform Social Analytics (/api/social: air-gapped CSV/JSON metrics, live sync, MoM analytics)
"""

import json
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from ..ai.creator_ideator import creator_ideator
from ..core.security import get_current_user
from ..db import get_db_context
from ..services.brand_matcher import brand_matcher
from ..services.pricing_engine import pricing_engine
from ..services.social_sync import SYNC_ADAPTERS, csv_adapter, json_adapter
from ..services.trend_radar import trend_radar
from ..services.youtube_engine import youtube_engine

# ==============================================================================
# 1. Creator Studio Sub-Router
# ==============================================================================

creator_router = APIRouter(prefix="/api/creator", tags=["Creator Studio"])


class IngestPayload(BaseModel):
    format: str = "json"
    data: Optional[list[dict[str, Any]]] = None
    csv_text: Optional[str] = None


class GenerateIdeasPayload(BaseModel):
    topic_seed: Optional[str] = ""
    preferred_format: Optional[str] = None


class CreateIdeaPayload(BaseModel):
    title: str
    format_type: str = "short"
    energy_points: int = 3
    hook_variations: list[dict[str, str]] = []
    title_variations: list[str] = []
    narrative_outline: str = ""
    status: str = "backlog"
    target_date: Optional[str] = None


class UpdateIdeaPayload(BaseModel):
    title: Optional[str] = None
    status: Optional[str] = None
    target_date: Optional[str] = None
    energy_points: Optional[int] = None
    narrative_outline: Optional[str] = None


class InjectTimelinePayload(BaseModel):
    target_date: Optional[str] = None


@creator_router.get("/overview")
def get_creator_overview():
    return youtube_engine.get_channel_overview()


@creator_router.get("/videos")
def list_creator_videos(cluster: Optional[str] = Query(None)):
    query = "SELECT * FROM creator_videos WHERE 1=1"
    params = []
    if cluster and cluster.lower() != "all":
        query += " AND cluster_category = ?"
        params.append(cluster)
    query += " ORDER BY published_at DESC"

    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute(query, params)
        return [dict(r) for r in cursor.fetchall()]


@creator_router.post("/ingest")
def ingest_youtube_telemetry(payload: IngestPayload):
    try:
        if payload.format.lower() == "csv":
            if not payload.csv_text:
                raise HTTPException(status_code=400, detail="Missing 'csv_text' for CSV format")
            records = youtube_engine.parse_csv_or_json(payload.csv_text, is_json=False)
        else:
            if payload.data is not None:
                records = [youtube_engine._normalize_record(r) for r in payload.data]
            elif payload.csv_text:
                records = youtube_engine.parse_csv_or_json(payload.csv_text, is_json=True)
            else:
                raise HTTPException(status_code=400, detail="Must provide 'data' array or 'csv_text'")

        result = youtube_engine.ingest_videos(records)
        return {"status": "success", "result": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@creator_router.post("/cluster")
def cluster_videos():
    return youtube_engine.cluster_videos()


@creator_router.get("/ideas")
def list_creator_ideas(status: Optional[str] = Query(None)):
    query = "SELECT * FROM creator_ideas WHERE 1=1"
    params = []
    if status and status.lower() != "all":
        query += " AND status = ?"
        params.append(status.lower())
    query += " ORDER BY id DESC"

    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute(query, params)
        ideas = []
        for r in cursor.fetchall():
            d = dict(r)
            d["hook_variations"] = json.loads(d["hook_variations"]) if d.get("hook_variations") else []
            d["title_variations"] = json.loads(d["title_variations"]) if d.get("title_variations") else []
            ideas.append(d)
        return ideas


@creator_router.post("/ideas/generate")
def generate_creator_ideas(payload: GenerateIdeasPayload):
    try:
        ideas = creator_ideator.generate_ideas(
            topic_seed=payload.topic_seed or "",
            preferred_format=payload.preferred_format
        )
        return ideas
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@creator_router.post("/ideas")
def create_creator_idea(payload: CreateIdeaPayload):
    with get_db_context() as conn:
        cursor = conn.cursor()
        now = datetime.now().isoformat()
        cursor.execute("""
            INSERT INTO creator_ideas (
                title, format_type, energy_points, hook_variations,
                title_variations, narrative_outline, status, target_date, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            payload.title, payload.format_type, payload.energy_points,
            json.dumps(payload.hook_variations), json.dumps(payload.title_variations),
            payload.narrative_outline, payload.status, payload.target_date, now
        ))
        idea_id = cursor.lastrowid
        return {"status": "created", "idea_id": idea_id}


@creator_router.put("/ideas/{idea_id}")
def update_creator_idea(idea_id: int, payload: UpdateIdeaPayload):
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM creator_ideas WHERE id = ?", (idea_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Idea not found")

        updates = []
        params = []
        if payload.status is not None:
            updates.append("status = ?")
            params.append(payload.status)
        if payload.title is not None:
            updates.append("title = ?")
            params.append(payload.title)
        if payload.target_date is not None:
            updates.append("target_date = ?")
            params.append(payload.target_date)
        if payload.energy_points is not None:
            updates.append("energy_points = ?")
            params.append(payload.energy_points)
        if payload.narrative_outline is not None:
            updates.append("narrative_outline = ?")
            params.append(payload.narrative_outline)

        if updates:
            params.append(idea_id)
            cursor.execute(f"UPDATE creator_ideas SET {', '.join(updates)} WHERE id = ?", params)

    return {"status": "updated", "idea_id": idea_id}


@creator_router.post("/ideas/{idea_id}/inject-timeline")
def inject_idea_timeline(idea_id: int, payload: InjectTimelinePayload = None):
    try:
        target_date = payload.target_date if payload else None
        result = creator_ideator.inject_idea_into_timeline(idea_id, target_date=target_date)
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@creator_router.get("/pricing")
def get_rate_card(niche: Optional[str] = Query("Developer Tools")):
    return pricing_engine.generate_full_rate_card(niche=niche)


@creator_router.get("/media-kit")
def get_media_kit():
    return pricing_engine.generate_media_kit()


# ==============================================================================
# 2. Brand Collaboration Radar Sub-Router
# ==============================================================================

brand_radar_router = APIRouter(prefix="/api/brands", tags=["Brand Collaboration Radar"])


class CreateCampaignPayload(BaseModel):
    brand_name: str
    campaign_title: str
    campaign_type: str = "sponsorship"
    budget_range: str = "$3,000 - $5,000"
    deliverables_description: str
    niche: str = "Developer Tools"
    deadline: Optional[str] = None
    brand_logo: Optional[str] = ""


class UpdateStatusPayload(BaseModel):
    outreach_status: str


@brand_radar_router.get("/campaigns")
def list_brand_campaigns(status: Optional[str] = Query(None), category: Optional[str] = Query(None)):
    return brand_matcher.list_campaigns(status=status, category=category)


@brand_radar_router.post("/campaigns")
def create_brand_campaign(payload: CreateCampaignPayload):
    match_score = brand_matcher.calculate_niche_alignment(
        campaign_niche=payload.niche,
        campaign_description=payload.deliverables_description
    )
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO brand_campaigns (
                brand_name, brand_logo, campaign_title, campaign_type,
                budget_range, deliverables_description, niche, deadline,
                outreach_status, match_score, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            payload.brand_name, payload.brand_logo or "", payload.campaign_title,
            payload.campaign_type, payload.budget_range, payload.deliverables_description,
            payload.niche, payload.deadline, "open", match_score, datetime.now().isoformat()
        ))
        campaign_id = cursor.lastrowid
    return {"status": "created", "campaign_id": campaign_id, "match_score": match_score}


@brand_radar_router.put("/campaigns/{campaign_id}/status")
def update_campaign_crm_status(campaign_id: int, payload: UpdateStatusPayload):
    try:
        return brand_matcher.update_campaign_status(campaign_id, payload.outreach_status)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@brand_radar_router.post("/campaigns/{campaign_id}/pitch")
def generate_pitch(campaign_id: int):
    try:
        return brand_matcher.generate_pitch_copy(campaign_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ==============================================================================
# 3. Creator Economy Trend Radar Sub-Router
# ==============================================================================

trends_router = APIRouter(prefix="/api/trends", tags=["Creator Economy Trend Radar"])


@trends_router.get("")
def list_trends(category: Optional[str] = Query(None), phase: Optional[str] = Query(None), search: Optional[str] = Query(None)):
    return trend_radar.list_trends(category=category, phase=phase, search=search)


@trends_router.post("/sync")
def sync_trends():
    return trend_radar.sync_external_radar()


@trends_router.post("/{trend_id}/brief")
def generate_trend_brief(trend_id: int):
    try:
        return trend_radar.generate_brief_from_trend(trend_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ==============================================================================
# 4. Marketing Campaigns Hub Sub-Router
# ==============================================================================

marketing_router = APIRouter(prefix="/api/marketing", tags=["marketing"])


class MarketingCampaign(BaseModel):
    campaign_name: str
    spend: float = 0.0
    impressions: int = 0
    clicks: int = 0
    conversions: int = 0
    revenue: float = 0.0


@marketing_router.get("")
def list_campaigns():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM marketing_campaigns ORDER BY updated_at DESC")
        rows = cursor.fetchall()
        results = []
        for r in rows:
            d = dict(r)
            spend = d["spend"]
            rev = d["revenue"]
            clicks = d["clicks"]
            d["roas"] = round(rev / spend, 2) if spend > 0 else 0.0
            d["cpc"] = round(spend / clicks, 2) if clicks > 0 else 0.0
            d["ctr"] = round((clicks / d["impressions"]) * 100, 2) if d["impressions"] > 0 else 0.0
            d["cpa"] = round(spend / d["conversions"], 2) if d["conversions"] > 0 else 0.0
            results.append(d)
        return results


@marketing_router.post("")
def create_campaign(campaign: MarketingCampaign):
    with get_db_context() as conn:
        cursor = conn.cursor()
        now = datetime.now().isoformat()
        cursor.execute("""
            INSERT INTO marketing_campaigns 
            (campaign_name, spend, impressions, clicks, conversions, revenue, created_at, updated_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            campaign.campaign_name, campaign.spend, campaign.impressions, 
            campaign.clicks, campaign.conversions, campaign.revenue, now, now
        ))
        conn.commit()
        return {"success": True, "id": cursor.lastrowid}


# ==============================================================================
# 5. Cross-Platform Social Media Analytics Sub-Router
# ==============================================================================

social_router = APIRouter(prefix="/api/social", tags=["social"], dependencies=[Depends(get_current_user)])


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


class CredentialSaveRequest(BaseModel):
    platform: str = Field(..., pattern="^(youtube|instagram|twitter)$")
    api_key: str = Field(..., min_length=1, max_length=1000)


@social_router.get("/metrics")
def get_social_metrics(
    platform: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    limit: int = Query(100, ge=1, le=1000),
    user: dict = Depends(get_current_user),
):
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


@social_router.post("/import")
def import_social_metrics(payload: JSONImportRequest, user: dict = Depends(get_current_user)):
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


@social_router.post("/import-csv")
def import_csv_metrics(payload: CSVImportRequest, user: dict = Depends(get_current_user)):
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


@social_router.post("/credentials")
def save_social_credentials(payload: CredentialSaveRequest, user: dict = Depends(get_current_user)):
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


@social_router.post("/sync/{platform}")
def sync_platform(platform: str, payload: SyncRequest, user: dict = Depends(get_current_user)):
    adapter = SYNC_ADAPTERS.get(platform)
    if not adapter:
        raise HTTPException(status_code=400, detail=f"Unsupported platform: {platform}")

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


@social_router.get("/analytics")
def get_social_analytics(user: dict = Depends(get_current_user)):
    with get_db_context() as conn:
        cursor = conn.cursor()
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

        cursor.execute("""
            SELECT SUM(impressions) as total_impressions,
                   SUM(reach) as total_reach,
                   AVG(engagement_rate) as avg_engagement,
                   SUM(clicks) as total_clicks,
                   SUM(estimated_revenue) as total_revenue
            FROM social_metrics
        """)
        totals = dict(cursor.fetchone() or {})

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


@social_router.post("/feed-marketing")
def feed_metrics_to_marketing(user: dict = Depends(get_current_user)):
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


# ==============================================================================
# Master Consolidated Creator Domain Router
# ==============================================================================

creator_domain_router = APIRouter()
creator_domain_router.include_router(creator_router)
creator_domain_router.include_router(brand_radar_router)
creator_domain_router.include_router(trends_router)
creator_domain_router.include_router(marketing_router)
creator_domain_router.include_router(social_router)
router = creator_domain_router
