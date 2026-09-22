import React, { useState, useEffect, useCallback } from 'react';
import {
  Briefcase, DollarSign, Shield, CheckCircle2,
  FileText, ArrowRight, ExternalLink, Send, Sparkles,
  Award, X
} from 'lucide-react';

export default function BrandRadarView() {
  const [campaigns, setCampaigns] = useState([]);
  const [rateCard, setRateCard] = useState(null);
  const [mediaKit, setMediaKit] = useState(null);
  const [activeStage, setActiveStage] = useState('all');
  const [loading, setLoading] = useState(true);

  // Modals state
  const [pitchData, setPitchData] = useState(null);
  const [showMediaKit, setShowMediaKit] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchData = useCallback(async () => {
    try {
      const [campRes, ratesRes, kitRes] = await Promise.all([
        fetch(`/api/brands/campaigns${activeStage !== 'all' ? `?status=${activeStage}` : ''}`, { credentials: 'include' }),
        fetch('/api/creator/pricing', { credentials: 'include' }),
        fetch('/api/creator/media-kit', { credentials: 'include' })
      ]);
      if (campRes.ok) setCampaigns(await campRes.json());
      if (ratesRes.ok) setRateCard(await ratesRes.json());
      if (kitRes.ok) setMediaKit(await kitRes.json());
    } catch (err) {
      console.error('Failed to load brand data', err);
    } finally {
      setLoading(false);
    }
  }, [activeStage]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUpdateStatus = async (campaignId, newStatus) => {
    try {
      const res = await fetch(`/api/brands/campaigns/${campaignId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ outreach_status: newStatus })
      });
      if (res.ok) {
        await res.json();
        if (newStatus === 'contracted') {
          showToast(`Deal contracted! Client & Deliverables task automatically scheduled.`);
        } else {
          showToast(`Status updated to ${newStatus}`);
        }
        fetchData();
      }
    } catch {
      showToast('Status update failed', 'error');
    }
  };

  const handleGeneratePitch = async (campaignId) => {
    try {
      const res = await fetch(`/api/brands/campaigns/${campaignId}/pitch`, {
        method: 'POST',
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setPitchData(data);
      }
    } catch {
      showToast('Failed to generate pitch', 'error');
    }
  };

  const stages = [
    { id: 'all', label: 'All Deals' },
    { id: 'open', label: 'Open Briefs' },
    { id: 'pitched', label: 'Pitched' },
    { id: 'contracted', label: 'Contract Signed' }
  ];

  if (loading) {
    return (
      <div className="view-content">
        <div className="skeleton skeleton-card" style={{ height: 180 }} />
        <div className="skeleton skeleton-card" style={{ height: 320 }} />
      </div>
    );
  }

  const integratedRate = rateCard?.rates?.integrated_segment?.final_rate_floor || 2400;
  const dedicatedRate = rateCard?.rates?.dedicated_video?.final_rate_floor || 6500;
  const ehr = rateCard?.rates?.integrated_segment?.effective_hourly_rate || 85.0;

  return (
    <div className="view-content">
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 9999,
          padding: '12px 20px', borderRadius: 'var(--radius-sm)',
          background: toast.type === 'error' ? 'var(--apple-red)' : 'var(--apple-green)',
          color: '#ffffff', fontWeight: 600, fontSize: 'var(--text-subheadline)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.3)', backdropFilter: 'blur(15px)'
        }}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="timeline-header-wrap">
        <div>
          <div className="timeline-header-subtitle">COMMERCIAL RADAR & CRM</div>
          <h1 className="timeline-header-title">Brand Marketplace & Rate Card</h1>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button className="btn-secondary" onClick={() => setShowMediaKit(true)}>
            <Award size={14} /> Verified Media Kit
          </button>
        </div>
      </div>

      {/* Dynamic Rate Card Banner */}
      <div className="card glass-panel" style={{
        marginBottom: 'var(--space-6)',
        background: 'linear-gradient(135deg, rgba(52, 199, 89, 0.08) 0%, rgba(0, 113, 227, 0.08) 100%)',
        border: '1px solid rgba(52, 199, 89, 0.25)', borderRadius: 'var(--radius-lg)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 'var(--text-caption)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--apple-green)', marginBottom: 4 }}>
              Algorithmic Rate Card Floor
            </div>
            <h2 style={{ fontSize: 'var(--text-title-2)', fontWeight: 700 }}>
              Minimum Viable Sponsorship Rates
            </h2>
            <p style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-secondary)', marginTop: 4 }}>
              Calculated via Effective Hourly Rate (${ehr}/hr EHR) and Verified 30-day CPM Baseline
            </p>
          </div>

          <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <div style={{ textAlign: 'center', padding: '12px 20px', background: 'var(--system-card-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--separator)' }}>
              <div style={{ fontSize: 'var(--text-micro)', color: 'var(--label-secondary)', textTransform: 'uppercase' }}>
                60s Mid-Roll Floor
              </div>
              <div style={{ fontSize: 'var(--text-title-2)', fontWeight: 700, color: 'var(--apple-green)' }}>
                ${integratedRate.toLocaleString()}
              </div>
            </div>

            <div style={{ textAlign: 'center', padding: '12px 20px', background: 'var(--system-card-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--separator)' }}>
              <div style={{ fontSize: 'var(--text-micro)', color: 'var(--label-secondary)', textTransform: 'uppercase' }}>
                Dedicated Video Floor
              </div>
              <div style={{ fontSize: 'var(--text-title-2)', fontWeight: 700, color: 'var(--apple-blue)' }}>
                ${dedicatedRate.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CRM Pipeline Filter Pills */}
      <div className="segmented-control" style={{ marginBottom: 'var(--space-6)' }}>
        {stages.map(s => (
          <button
            key={s.id}
            className={`segmented-option ${activeStage === s.id ? 'active' : ''}`}
            onClick={() => setActiveStage(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Brand Campaigns Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 'var(--space-5)' }}>
        {campaigns.map(camp => {
          const isContracted = camp.outreach_status === 'contracted';
          const isPitched = camp.outreach_status === 'pitched';
          const matchPct = Math.round(camp.match_score * 100);

          return (
            <div key={camp.id} className="sparkline-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 'var(--radius-sm)',
                      background: 'var(--system-fill)', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontWeight: 700, color: 'var(--apple-blue)'
                    }}>
                      {camp.brand_name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 'var(--text-subheadline)' }}>{camp.brand_name}</div>
                      <div style={{ fontSize: 'var(--text-micro)', color: 'var(--label-tertiary)' }}>{camp.niche}</div>
                    </div>
                  </div>

                  <span className="tag-chip tag-green" title="Niche vector cosine alignment">
                    {matchPct}% Match
                  </span>
                </div>

                <h3 style={{ fontSize: 'var(--text-title-3)', fontWeight: 600, color: 'var(--label-primary)', marginBottom: 8 }}>
                  {camp.campaign_title}
                </h3>

                <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                  <span className="tag-chip tag-blue" style={{ fontWeight: 700 }}>
                    Budget: {camp.budget_range}
                  </span>
                  <span className="tag-chip">
                    {camp.campaign_type}
                  </span>
                </div>

                <p style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-secondary)', lineHeight: 1.4, marginBottom: 16 }}>
                  {camp.deliverables_description}
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--separator)', paddingTop: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className={`status-pill ${isContracted ? 'active' : isPitched ? 'active' : 'locked'}`} style={{ textTransform: 'capitalize' }}>
                      {camp.outreach_status}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn-secondary" style={{ padding: '6px 10px', fontSize: 'var(--text-caption)' }}
                      onClick={() => handleGeneratePitch(camp.id)}>
                      <Sparkles size={12} /> Pitch
                    </button>
                    {!isContracted ? (
                      <button className="btn-primary" style={{ padding: '6px 12px', fontSize: 'var(--text-caption)' }}
                        onClick={() => handleUpdateStatus(camp.id, 'contracted')}>
                        Contract
                      </button>
                    ) : (
                      <span className="tag-chip tag-green" style={{ fontSize: 'var(--text-micro)' }}>
                        <CheckCircle2 size={11} style={{ marginRight: 4 }} /> In CRM
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tone Guard Pitch Modal */}
      {pitchData && (
        <div className="auth-overlay" onClick={() => setPitchData(null)}>
          <div className="auth-container" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h2 style={{ fontSize: 'var(--text-title-3)', fontWeight: 700 }}>Outreach Pitch Generator</h2>
                  <span className="status-pill active">{pitchData.tone_label}</span>
                </div>
                <p style={{ fontSize: 'var(--text-footnote)', color: 'var(--label-secondary)' }}>
                  Tone Guard verified: Friction risk score {pitchData.friction_risk_score} (Optimal)
                </p>
              </div>
              <button onClick={() => setPitchData(null)}><X size={18} /></button>
            </div>

            <div style={{
              background: 'var(--system-fill)', padding: '12px 16px', borderRadius: 'var(--radius-sm)',
              borderLeft: '4px solid var(--apple-blue)', marginBottom: 16, fontSize: 'var(--text-footnote)'
            }}>
              <strong>Boundary Coaching: </strong>
              <span style={{ color: 'var(--label-secondary)' }}>{pitchData.boundary_coaching}</span>
            </div>

            <textarea
              className="auth-field"
              rows={10}
              value={pitchData.pitch_draft}
              readOnly
              style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-caption)', lineHeight: 1.5, width: '100%', marginBottom: 16 }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn-secondary" onClick={() => {
                navigator.clipboard.writeText(pitchData.pitch_draft);
                showToast('Pitch copied to clipboard');
              }}>
                Copy to Clipboard
              </button>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-secondary" onClick={() => setPitchData(null)}>Close</button>
                <button className="btn-primary" onClick={() => {
                  handleUpdateStatus(pitchData.campaign_id, 'pitched');
                  setPitchData(null);
                }}>
                  <Send size={14} /> Mark as Pitched
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Media Kit Modal */}
      {showMediaKit && mediaKit && (
        <div className="auth-overlay" onClick={() => setShowMediaKit(false)}>
          <div className="auth-container" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--apple-blue)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Verified Edge Telemetry
                </div>
                <h2 style={{ fontSize: 'var(--text-title-2)', fontWeight: 700 }}>{mediaKit.channel_title}</h2>
                <p style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-secondary)' }}>{mediaKit.tagline}</p>
              </div>
              <button onClick={() => setShowMediaKit(false)}><X size={18} /></button>
            </div>

            {/* Metrics summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
              <div style={{ background: 'var(--system-fill)', padding: 12, borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>Monthly Views</div>
                <div style={{ fontSize: 'var(--text-title-3)', fontWeight: 700 }}>{(mediaKit.verified_metrics?.monthly_views || 0).toLocaleString()}</div>
              </div>
              <div style={{ background: 'var(--system-fill)', padding: 12, borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>Average APV</div>
                <div style={{ fontSize: 'var(--text-title-3)', fontWeight: 700, color: 'var(--apple-green)' }}>{mediaKit.verified_metrics?.avg_percentage_viewed}</div>
              </div>
              <div style={{ background: 'var(--system-fill)', padding: 12, borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>Click-Through Rate</div>
                <div style={{ fontSize: 'var(--text-title-3)', fontWeight: 700, color: 'var(--apple-blue)' }}>{mediaKit.verified_metrics?.avg_click_through_rate}</div>
              </div>
            </div>

            {/* Deliverables Rate Card */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 'var(--text-caption)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--label-secondary)', marginBottom: 8 }}>
                Standard Deliverable Packages
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {Object.entries(mediaKit.rate_card || {}).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--system-fill)', borderRadius: 'var(--radius-sm)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 'var(--text-subheadline)', textTransform: 'capitalize' }}>{k.replace('_', ' ')}</div>
                      <div style={{ fontSize: 'var(--text-micro)', color: 'var(--label-secondary)' }}>{v.deliverable}</div>
                    </div>
                    <span className="tag-chip tag-green" style={{ fontSize: 'var(--text-subheadline)', fontWeight: 700 }}>
                      {v.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--text-micro)', color: 'var(--label-tertiary)' }}>
                Audience: {mediaKit.verified_metrics?.audience_primary}
              </span>
              <button className="btn-primary" onClick={() => setShowMediaKit(false)}>Close Media Kit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
