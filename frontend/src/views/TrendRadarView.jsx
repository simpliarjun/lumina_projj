import React, { useState, useEffect, useCallback } from 'react';
import FocusTrap from 'focus-trap-react';
import {
  Flame, RefreshCw, Sparkles,
  ExternalLink, CheckCircle2, X
} from 'lucide-react';

export default function TrendRadarView() {
  const [trends, setTrends] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [briefModalData, setBriefModalData] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTrends = useCallback(async () => {
    try {
      const catParam = activeCategory !== 'all' ? `?category=${activeCategory}` : '';
      const res = await fetch(`/api/trends${catParam}`, { credentials: 'include' });
      if (res.ok) {
        setTrends(await res.json());
      }
    } catch (err) {
      console.error('Failed to load trends', err);
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    fetchTrends();
  }, [fetchTrends]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/trends/sync', { method: 'POST', credentials: 'include' });
      if (res.ok) {
        const d = await res.json();
        showToast(`Radar synchronized: ${d.new_trends_added} new signals identified.`);
        fetchTrends();
      }
    } catch {
      showToast('Sync failed', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleGenerateBrief = async (trendId) => {
    try {
      const res = await fetch(`/api/trends/${trendId}/brief`, { method: 'POST', credentials: 'include' });
      if (res.ok) {
        const brief = await res.json();
        setBriefModalData(brief);
        showToast('Creator Content Brief generated and added to Kanban!');
      }
    } catch {
      showToast('Failed to generate brief', 'error');
    }
  };

  const categories = [
    { id: 'all', label: 'All Vectors' },
    { id: 'algorithm', label: 'Algorithm Shifts' },
    { id: 'niche', label: 'Emerging Niches' },
    { id: 'format', label: 'Audio & Format' },
    { id: 'monetization', label: 'Monetization & CPMs' }
  ];

  if (loading) {
    return (
      <div className="view-content">
        <div className="skeleton skeleton-card" style={{ height: 260 }} />
        <div className="skeleton skeleton-card" style={{ height: 320 }} />
      </div>
    );
  }

  // Hero trend is the top velocity trend
  const heroTrend = trends[0];
  const remainingTrends = trends.slice(1);

  return (
    <div className="view-content">
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 9999,
          padding: '12px 20px', borderRadius: 'var(--radius-sm)',
          background: toast.type === 'error' ? 'var(--apple-red)' : 'var(--apple-green)',
          color: '#ffffff', fontWeight: 600, fontSize: 'var(--text-subheadline)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.45)'
        }}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="timeline-header-wrap">
        <div>
          <div className="timeline-header-subtitle">LIVE RADAR & SYNDICATION</div>
          <h1 className="timeline-header-title">Creator Economy Radar</h1>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button className="btn-primary" onClick={handleSync} disabled={syncing}>
            {syncing ? <RefreshCw size={14} className="spin-animation" /> : <RefreshCw size={14} />}
            Sync Radar Feeds
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="segmented-control" style={{ marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
        {categories.map(c => (
          <button
            key={c.id}
            className={`segmented-option ${activeCategory === c.id ? 'active' : ''}`}
            onClick={() => setActiveCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Hero Editorial Card (Apple News Style) */}
      {heroTrend && (
        <div className="card" style={{
          padding: '28px', marginBottom: 'var(--space-6)',
          backgroundColor: 'var(--discord-sidebar)',
          border: '1px solid var(--discord-blurple)', borderRadius: 'var(--radius-xl)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="status-pill active" style={{ textTransform: 'uppercase' }}>
                <Flame size={12} /> {heroTrend.opportunity_phase}
              </span>
              <span className="tag-chip" style={{ textTransform: 'uppercase' }}>
                {heroTrend.category}
              </span>
            </div>
            <span className="tag-chip tag-blue" style={{ fontSize: 'var(--text-footnote)', fontWeight: 700 }}>
              Velocity Index: {heroTrend.velocity_score}x
            </span>
          </div>

          <h2 style={{ fontSize: 'var(--text-title-1)', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 12 }}>
            {heroTrend.headline}
          </h2>
          <p style={{ fontSize: 'var(--text-body)', color: 'var(--label-secondary)', lineHeight: 1.5, maxWidth: 840, marginBottom: 20 }}>
            {heroTrend.summary}
          </p>

          <div style={{
            background: 'var(--system-fill)', padding: '16px 20px', borderRadius: 'var(--radius-md)',
            border: '1px solid var(--separator)', marginBottom: 24
          }}>
            <div style={{ fontSize: 'var(--text-caption)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--apple-blue)', marginBottom: 4 }}>
              Actionable Content Strategy
            </div>
            <div style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-primary)' }}>
              {heroTrend.actionable_takeaway}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button className="btn-primary" onClick={() => handleGenerateBrief(heroTrend.id)}>
              <Sparkles size={14} /> Synthesize Content Brief
            </button>
            {heroTrend.source_url && (
              <a href={heroTrend.source_url} target="_blank" rel="noreferrer" className="btn-secondary">
                Source Document <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Grid of Trends */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 'var(--space-5)' }}>
        {remainingTrends.map(t => {
          const isAscent = t.opportunity_phase === 'Early Ascent';
          const isPeak = t.opportunity_phase === 'Peak Saturation';
          const phaseColor = isAscent ? 'var(--apple-green)' : isPeak ? 'var(--apple-orange)' : 'var(--apple-red)';

          return (
            <div key={t.id} className="sparkline-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="tag-chip" style={{ color: phaseColor, borderColor: phaseColor, fontWeight: 700 }}>
                    {t.opportunity_phase}
                  </span>
                  <span className="tag-chip tag-blue">
                    {t.velocity_score}x Velocity
                  </span>
                </div>

                <h3 style={{ fontSize: 'var(--text-title-3)', fontWeight: 600, color: 'var(--label-primary)', marginBottom: 8, lineHeight: 1.3 }}>
                  {t.headline}
                </h3>
                <p style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-secondary)', lineHeight: 1.4, marginBottom: 16 }}>
                  {t.summary}
                </p>
              </div>

              <div>
                <div style={{ background: 'var(--system-fill)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: 'var(--text-caption)' }}>
                  <strong style={{ color: 'var(--label-primary)' }}>Takeaway: </strong>
                  <span style={{ color: 'var(--label-secondary)' }}>{t.actionable_takeaway}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--separator)', paddingTop: 12 }}>
                  <button className="btn-primary" style={{ padding: '6px 12px', fontSize: 'var(--text-caption)' }}
                    onClick={() => handleGenerateBrief(t.id)}>
                    <Sparkles size={12} /> Generate Brief
                  </button>
                  {t.source_url && (
                    <a href={t.source_url} target="_blank" rel="noreferrer" className="btn-link" style={{ fontSize: 'var(--text-caption)' }}>
                      Intel <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Brief Preview Modal */}
      {briefModalData && (
        <FocusTrap focusTrapOptions={{ allowOutsideClick: true, escapeDeactivates: true, onDeactivate: () => setBriefModalData(null) }}>
          <div className="auth-overlay" onClick={() => setBriefModalData(null)}>
            <div
              className="auth-container"
              role="dialog"
              aria-modal="true"
              aria-label="Content Brief Generated"
              onClick={e => e.stopPropagation()}
              style={{ maxWidth: 600 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <span className="tag-chip tag-green" style={{ marginBottom: 4 }}>
                    <CheckCircle2 size={12} style={{ marginRight: 4 }} /> Injected into Creator Kanban
                  </span>
                  <h2 style={{ fontSize: 'var(--text-title-3)', fontWeight: 700 }}>Content Brief Generated</h2>
                </div>
                <button type="button" className="discord-icon-button" aria-label="Close" onClick={() => setBriefModalData(null)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 'var(--text-headline)', marginBottom: 6 }}>
                {briefModalData.title}
              </div>
              <span className="tag-chip">{briefModalData.format_type.toUpperCase()} · {briefModalData.energy_points} EP</span>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 'var(--text-caption)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--label-secondary)', marginBottom: 6 }}>
                Synthesized Hook
              </div>
              <div className="inset-group" style={{ margin: 0, padding: 12 }}>
                <div style={{ fontStyle: 'italic', fontSize: 'var(--text-subheadline)' }}>
                  "{briefModalData.hooks?.[0]?.script}"
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 'var(--text-caption)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--label-secondary)', marginBottom: 6 }}>
                Production Outline
              </div>
              <pre style={{
                background: 'var(--system-fill)', padding: 12, borderRadius: 'var(--radius-sm)',
                fontFamily: 'var(--font-mono)', fontSize: 'var(--text-caption)', whiteSpace: 'pre-wrap'
              }}>
                {briefModalData.narrative_outline}
              </pre>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-primary" onClick={() => setBriefModalData(null)}>Done</button>
            </div>
            </div>
          </div>
        </FocusTrap>
      )}
    </div>
  );
}
