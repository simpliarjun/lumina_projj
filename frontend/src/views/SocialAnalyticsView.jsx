import React, { useState, useEffect, useCallback, useRef } from 'react';
import FocusTrap from 'focus-trap-react';
import {
  TrendingUp, Eye, MousePointerClick, DollarSign,
  Users, Upload, RefreshCw, FileText, ArrowUpRight, ArrowDownRight, X
} from 'lucide-react';

function MetricRing({ value, max, label, color, icon: Icon, suffix = '' }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  const circumference = 2 * Math.PI * 42;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="metric-ring-card">
      <div className="metric-ring-svg-wrap">
        <svg viewBox="0 0 100 100" className="metric-ring-svg">
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--system-fill)" strokeWidth="6" />
          <circle
            cx="50" cy="50" r="42" fill="none"
            stroke={color} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 1s var(--ease-apple)', transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
          />
        </svg>
        <div className="metric-ring-center">
          <Icon size={18} style={{ color }} />
        </div>
      </div>
      <div className="metric-ring-label">{label}</div>
      <div className="metric-ring-value" style={{ color }}>
        {typeof value === 'number' ? value.toLocaleString() : value}{suffix}
      </div>
    </div>
  );
}

function SparklineChart({ data, dataKey, color, label }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length === 0) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const values = data.map(d => d[dataKey] || 0);
    const maxVal = Math.max(...values, 1);
    const minVal = Math.min(...values, 0);
    const range = maxVal - minVal || 1;

    const xStep = width / Math.max(values.length - 1, 1);

    // Gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, color + '30');
    gradient.addColorStop(1, color + '05');

    ctx.clearRect(0, 0, width, height);

    // Draw fill
    ctx.beginPath();
    ctx.moveTo(0, height);
    values.forEach((v, i) => {
      const x = i * xStep;
      const y = height - ((v - minVal) / range) * (height - 8) - 4;
      if (i === 0) ctx.lineTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo((values.length - 1) * xStep, height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw line
    ctx.beginPath();
    values.forEach((v, i) => {
      const x = i * xStep;
      const y = height - ((v - minVal) / range) * (height - 8) - 4;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }, [data, dataKey, color]);

  return (
    <div className="sparkline-card">
      <div className="sparkline-header">
        <span className="sparkline-label">{label}</span>
        {data && data.length > 0 && (
          <span className="sparkline-delta" style={{ color }}>
            {data[data.length - 1]?.[dataKey] > data[0]?.[dataKey] ? (
              <><ArrowUpRight size={12} /> +{((data[data.length - 1]?.[dataKey] / Math.max(data[0]?.[dataKey], 1) - 1) * 100).toFixed(1)}%</>
            ) : (
              <><ArrowDownRight size={12} /> {((data[data.length - 1]?.[dataKey] / Math.max(data[0]?.[dataKey], 1) - 1) * 100).toFixed(1)}%</>
            )}
          </span>
        )}
      </div>
      <canvas ref={canvasRef} className="sparkline-canvas" />
    </div>
  );
}

export default function SocialAnalyticsView() {
  const [analytics, setAnalytics] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [activePlatform, setActivePlatform] = useState('all');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importType, setImportType] = useState('json');
  const [importPlatform, setImportPlatform] = useState('custom');
  const [loading, setLoading] = useState(true);
  const [feedingMarketing, setFeedingMarketing] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [analyticsRes, metricsRes] = await Promise.all([
        fetch('/api/social/analytics', { credentials: 'include' }),
        fetch(`/api/social/metrics?limit=100${activePlatform !== 'all' ? `&platform=${activePlatform}` : ''}`, { credentials: 'include' }),
      ]);
      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
      if (metricsRes.ok) setMetrics(await metricsRes.json());
    } catch { /* */ }
    finally { setLoading(false); }
  }, [activePlatform]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleFeedMarketing = async () => {
    setFeedingMarketing(true);
    try {
      const res = await fetch('/api/social/feed-marketing', {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setStatusBanner({
          type: 'success',
          text: `Marketing Hub synchronized: fed ${(data.fed_impressions || 0).toLocaleString()} impressions, ${data.fed_clicks || 0} clicks, and $${(data.fed_revenue || 0).toFixed(2)} revenue.`
        });
      } else {
        const err = await res.json();
        setStatusBanner({ type: 'error', text: err.detail || 'Failed to feed marketing hub.' });
      }
    } catch (e) {
      setStatusBanner({ type: 'error', text: `Network error feeding marketing hub: ${e.message}` });
    } finally {
      setFeedingMarketing(false);
    }
  };

  const handleImport = async () => {
    try {
      let res;
      if (importType === 'json') {
        const data = JSON.parse(importText);
        res = await fetch('/api/social/import', {
          method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: Array.isArray(data) ? data : [data], platform: importPlatform }),
        });
      } else {
        res = await fetch('/api/social/import-csv', {
          method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csv_text: importText, platform: importPlatform }),
        });
      }
      if (res.ok) {
        const result = await res.json();
        setStatusBanner({ type: 'success', text: `Imported ${result.imported} of ${result.total} records.` });
        setShowImport(false);
        setImportText('');
        fetchData();
      } else {
        const err = await res.json();
        setStatusBanner({ type: 'error', text: err.detail || 'Import failed.' });
      }
    } catch (e) {
      setStatusBanner({ type: 'error', text: `Parse error: ${e.message}` });
    }
  };

  const platforms = ['all', 'youtube', 'instagram', 'twitter', 'custom'];
  const platformColors = {
    youtube: '#FF0000', instagram: '#E1306C', twitter: '#1DA1F2', custom: 'var(--apple-purple)',
  };

  if (loading) {
    return (
      <div className="view-content">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
    );
  }

  const totals = analytics?.totals || {};

  return (
    <div className="view-content">
      <div className="timeline-header-wrap">
        <div>
          <div className="timeline-header-subtitle">ANALYTICS</div>
          <h1 className="timeline-header-title">Social Media</h1>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <button
            className="btn-primary"
            onClick={handleFeedMarketing}
            disabled={feedingMarketing}
            style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}
          >
            {feedingMarketing ? <RefreshCw size={14} className="spin-animation" /> : <TrendingUp size={14} />}
            Feed into Marketing Hub
          </button>
          <button className="btn-secondary" onClick={() => setShowImport(!showImport)}>
            <Upload size={14} /> Import
          </button>
          <button className="btn-secondary" onClick={fetchData} aria-label="Refresh social metrics">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className="card"
          role={statusBanner.type === 'error' ? 'alert' : 'status'}
          style={{
            marginBottom: 'var(--space-4)',
            borderColor: statusBanner.type === 'error' ? '#DA373C' : '#248046',
            color: statusBanner.type === 'error' ? '#F89898' : '#7FE09E',
            padding: '10px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span>{statusBanner.text}</span>
          <button type="button" className="btn-secondary" onClick={() => setStatusBanner(null)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Platform Switcher */}
      <div className="segmented-control" style={{ marginBottom: 'var(--space-6)' }}>
        {platforms.map(p => (
          <button
            key={p}
            className={`segmented-option ${activePlatform === p ? 'active' : ''}`}
            onClick={() => setActivePlatform(p)}
          >
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      {/* Metric Rings */}
      <div className="metric-ring-grid">
        <MetricRing
          value={totals.total_impressions || 0} max={1000000}
          label="Impressions" color="var(--apple-blue)" icon={Eye}
        />
        <MetricRing
          value={totals.total_reach || 0} max={500000}
          label="Reach" color="var(--apple-green)" icon={Users}
        />
        <MetricRing
          value={parseFloat(totals.avg_engagement || 0).toFixed(1)} max={10}
          label="Engagement" color="var(--apple-orange)" icon={TrendingUp} suffix="%"
        />
        <MetricRing
          value={totals.total_clicks || 0} max={100000}
          label="Clicks" color="var(--apple-purple)" icon={MousePointerClick}
        />
        <MetricRing
          value={parseFloat(totals.total_revenue || 0).toFixed(0)} max={10000}
          label="Revenue" color="var(--apple-green)" icon={DollarSign} suffix="$"
        />
      </div>

      {/* Sparkline Trends */}
      {analytics?.trend_30d && analytics.trend_30d.length > 0 && (
        <div className="sparkline-grid">
          <SparklineChart data={analytics.trend_30d} dataKey="impressions" color="var(--apple-blue)" label="Impressions (30d)" />
          <SparklineChart data={analytics.trend_30d} dataKey="reach" color="var(--apple-green)" label="Reach (30d)" />
          <SparklineChart data={analytics.trend_30d} dataKey="clicks" color="var(--apple-purple)" label="Clicks (30d)" />
          <SparklineChart data={analytics.trend_30d} dataKey="engagement_rate" color="var(--apple-orange)" label="Engagement (30d)" />
        </div>
      )}

      {/* Platform Breakdown */}
      {analytics?.platforms && analytics.platforms.length > 0 && (
        <div className="card" style={{ marginTop: 'var(--space-5)' }}>
          <div className="card-header">
            <div className="card-title">Platform Breakdown</div>
          </div>
          <div className="inset-group" style={{ margin: 0, boxShadow: 'none' }}>
            {analytics.platforms.map(p => (
              <div key={p.platform} className="inset-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <span
                    className="admin-audit-dot"
                    style={{ backgroundColor: platformColors[p.platform] || 'var(--label-secondary)' }}
                  />
                  <span style={{ fontWeight: 600 }}>{p.platform}</span>
                  <span className="tag-chip">{p.data_points} records</span>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
                  <span className="tag-chip tag-blue">{(p.total_impressions || 0).toLocaleString()} impr</span>
                  <span className="tag-chip tag-green">{parseFloat(p.avg_engagement || 0).toFixed(1)}% eng</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Month-over-Month Growth */}
      {analytics?.mom_growth && (
        <div className="card" style={{ marginTop: 'var(--space-5)' }}>
          <div className="card-header">
            <div className="card-title">Month-over-Month Performance</div>
            <span className="tag-chip tag-blue">MoM Trends</span>
          </div>
          <div className="inset-group" style={{ margin: 0, boxShadow: 'none' }}>
            <div className="inset-row">
              <span>Impressions Growth</span>
              <span className={`tag-chip ${(analytics.mom_growth.impressions_pct || 0) >= 0 ? 'tag-green' : 'tag-red'}`}>
                {(analytics.mom_growth.impressions_pct || 0) >= 0 ? '+' : ''}{analytics.mom_growth.impressions_pct}%
              </span>
            </div>
            <div className="inset-row">
              <span>Reach Growth</span>
              <span className={`tag-chip ${(analytics.mom_growth.reach_pct || 0) >= 0 ? 'tag-green' : 'tag-red'}`}>
                {(analytics.mom_growth.reach_pct || 0) >= 0 ? '+' : ''}{analytics.mom_growth.reach_pct}%
              </span>
            </div>
            <div className="inset-row">
              <span>Clicks Growth</span>
              <span className={`tag-chip ${(analytics.mom_growth.clicks_pct || 0) >= 0 ? 'tag-green' : 'tag-red'}`}>
                {(analytics.mom_growth.clicks_pct || 0) >= 0 ? '+' : ''}{analytics.mom_growth.clicks_pct}%
              </span>
            </div>
            <div className="inset-row">
              <span>Engagement Rate Delta</span>
              <span className={`tag-chip ${(analytics.mom_growth.engagement_pct || 0) >= 0 ? 'tag-green' : 'tag-red'}`}>
                {(analytics.mom_growth.engagement_pct || 0) >= 0 ? '+' : ''}{analytics.mom_growth.engagement_pct || 0}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Engagement Benchmarks */}
      {analytics?.benchmarks && Object.keys(analytics.benchmarks).length > 0 && (
        <div className="card" style={{ marginTop: 'var(--space-5)' }}>
          <div className="card-header">
            <div className="card-title">Platform Engagement Benchmarks</div>
            <span className="tag-chip">Industry Baseline</span>
          </div>
          <div className="inset-group" style={{ margin: 0, boxShadow: 'none' }}>
            {Object.entries(analytics.benchmarks).map(([pName, bm]) => {
              const pData = (analytics.platforms || []).find((p) => p.platform === pName);
              const actualPct = pData ? Number(pData.avg_engagement || 0).toFixed(1) : '0.0';
              const above = Number(actualPct) >= Number(bm.benchmark || 0);
              return (
                <div key={pName} className="inset-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <span className="admin-audit-dot" style={{ backgroundColor: platformColors[pName] || 'var(--label-secondary)' }} />
                    <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{pName}</span>
                    <span className="tag-chip">Target: {bm.benchmark}{bm.unit || '%'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <span className="tag-chip tag-blue">Actual: {actualPct}%</span>
                    <span className={`status-pill ${above ? 'active' : 'locked'}`}>
                      {above ? 'Above benchmark' : 'Below target'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Metrics Table */}
      {metrics.length > 0 && (
        <div className="card" style={{ marginTop: 'var(--space-5)' }}>
          <div className="card-header">
            <div className="card-title">Recent Metrics</div>
            <span className="tag-chip">{metrics.length} records</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th><th>Platform</th><th>Impressions</th><th>Reach</th>
                  <th>Engagement</th><th>Clicks</th>
                </tr>
              </thead>
              <tbody>
                {metrics.slice(0, 20).map(m => (
                  <tr key={m.id}>
                    <td>{m.date}</td>
                    <td>
                      <span className="tag-chip" style={{ fontSize: 'var(--text-micro)' }}>{m.platform}</span>
                    </td>
                    <td>{(m.impressions || 0).toLocaleString()}</td>
                    <td>{(m.reach || 0).toLocaleString()}</td>
                    <td>{parseFloat(m.engagement_rate || 0).toFixed(1)}%</td>
                    <td>{(m.clicks || 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImport && (
        <FocusTrap focusTrapOptions={{ allowOutsideClick: true, escapeDeactivates: true, onDeactivate: () => setShowImport(false) }}>
          <div className="modal-overlay" onClick={() => setShowImport(false)}>
            <div
              className="modal-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Import Social Metrics"
              onClick={e => e.stopPropagation()}
              style={{ maxWidth: 560 }}
            >
              <div className="modal-sheet-header">
                <h2 style={{ fontSize: 'var(--text-title-3)', fontWeight: 600 }}>Import Social Data</h2>
                <button type="button" className="discord-icon-button" aria-label="Close" onClick={() => setShowImport(false)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            <div className="modal-sheet-body">
              <div className="form-group">
                <label className="form-label">Format</label>
                <div className="segmented-control">
                  <button className={`segmented-option ${importType === 'json' ? 'active' : ''}`}
                    onClick={() => setImportType('json')}>JSON</button>
                  <button className={`segmented-option ${importType === 'csv' ? 'active' : ''}`}
                    onClick={() => setImportType('csv')}>CSV</button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Platform</label>
                <select value={importPlatform} onChange={e => setImportPlatform(e.target.value)} style={{ width: '100%' }}>
                  <option value="custom">Custom</option>
                  <option value="youtube">YouTube</option>
                  <option value="instagram">Instagram</option>
                  <option value="twitter">X / Twitter</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Data</label>
                <textarea
                  value={importText} onChange={e => setImportText(e.target.value)}
                  rows={8} style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-caption)' }}
                  placeholder={importType === 'json'
                    ? '[{"date":"2024-01-15","impressions":5000,"reach":3200,"engagement_rate":4.5}]'
                    : 'date,impressions,reach,engagement_rate,clicks\n2024-01-15,5000,3200,4.5,120'}
                />
              </div>
            </div>
            <div className="modal-sheet-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowImport(false)}>Cancel</button>
              <button type="button" className="btn-primary" onClick={handleImport} disabled={!importText.trim()}>
                <FileText size={14} /> Import Data
              </button>
            </div>
            </div>
          </div>
        </FocusTrap>
      )}
    </div>
  );
}
