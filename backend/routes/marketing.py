from datetime import datetime

from fastapi import APIRouter
from pydantic import BaseModel

from ..db import get_db_context

router = APIRouter(prefix="/api/marketing", tags=["marketing"])

class MarketingCampaign(BaseModel):
    campaign_name: str
    spend: float = 0.0
    impressions: int = 0
    clicks: int = 0
    conversions: int = 0
    revenue: float = 0.0

@router.get("")
def list_campaigns():
    with get_db_context() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM marketing_campaigns ORDER BY updated_at DESC")
        rows = cursor.fetchall()
        
        results = []
        for r in rows:
            d = dict(r)
            # Calculate KPIs
            spend = d["spend"]
            rev = d["revenue"]
            clicks = d["clicks"]
            
            d["roas"] = round(rev / spend, 2) if spend > 0 else 0.0
            d["cpc"] = round(spend / clicks, 2) if clicks > 0 else 0.0
            d["ctr"] = round((clicks / d["impressions"]) * 100, 2) if d["impressions"] > 0 else 0.0
            d["cpa"] = round(spend / d["conversions"], 2) if d["conversions"] > 0 else 0.0
            results.append(d)
            
        return results

@router.post("")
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
