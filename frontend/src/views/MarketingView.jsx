import React, { useState, useEffect } from 'react';
import { TrendingUp, RefreshCw, BarChart2, DollarSign } from 'lucide-react';

export default function MarketingView() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/marketing');
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data);
      }
    } catch (e) {
      console.error("Failed to load campaigns", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const totalSpend = campaigns.reduce((sum, c) => sum + c.spend, 0);
  const totalRevenue = campaigns.reduce((sum, c) => sum + c.revenue, 0);
  const globalRoas = totalSpend > 0 ? (totalRevenue / totalSpend).toFixed(2) : '0.00';

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
        <div>
          <div style={{ fontSize: 'var(--text-footnote)', fontWeight: '500', color: 'var(--apple-purple)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Performance Marketing
          </div>
          <h2 style={{ fontSize: 'var(--text-title-1)', fontWeight: '700', letterSpacing: '-0.025em', color: 'var(--label-primary)', marginTop: '2px' }}>
            Campaign Hub
          </h2>
        </div>
        <button className="btn-secondary" onClick={fetchCampaigns} disabled={loading} style={{ padding: '6px' }}>
          <RefreshCw size={16} className={loading ? 'spin-animation' : ''} />
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
            <DollarSign size={16} color="var(--apple-purple)" />
            <span className="card-title">Total Ad Spend</span>
          </div>
          <div style={{ fontSize: 'var(--text-hero)', fontWeight: '700', color: 'var(--label-primary)' }}>
            ${totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
        
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
            <TrendingUp size={16} color="var(--apple-green)" />
            <span className="card-title">Global ROAS</span>
          </div>
          <div style={{ fontSize: 'var(--text-hero)', fontWeight: '700', color: 'var(--apple-green)' }}>
            {globalRoas}x
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
          <BarChart2 size={16} color="var(--apple-blue)" />
          <span className="card-title">Active Campaigns</span>
        </div>
        
        {campaigns.length === 0 && !loading ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-4)', color: 'var(--label-secondary)' }}>
            No campaigns tracked yet. Use the API to post new campaign data.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {campaigns.map(camp => (
              <div key={camp.id} style={{
                padding: 'var(--space-3)',
                backgroundColor: 'var(--system-fill)',
                borderRadius: 'var(--radius-control)',
                display: 'grid',
                gridTemplateColumns: '2fr 1fr 1fr 1fr',
                alignItems: 'center',
                gap: 'var(--space-2)'
              }}>
                <div>
                  <div style={{ fontSize: 'var(--text-subheadline)', fontWeight: '600' }}>{camp.campaign_name}</div>
                  <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
                    {camp.impressions.toLocaleString()} Imp &bull; {camp.clicks.toLocaleString()} Clicks
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>Spend</div>
                  <div style={{ fontWeight: '500' }}>${camp.spend.toLocaleString(undefined, {minimumFractionDigits:2})}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>CPC</div>
                  <div style={{ fontWeight: '500' }}>${camp.cpc.toFixed(2)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>ROAS</div>
                  <div style={{ fontWeight: '600', color: camp.roas > 1 ? 'var(--apple-green)' : 'var(--apple-orange)' }}>
                    {camp.roas}x
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
