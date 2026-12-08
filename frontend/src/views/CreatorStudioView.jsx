import React, { useState, useEffect, useCallback } from 'react';
import FocusTrap from 'focus-trap-react';
import {
  Sparkles, TrendingUp, Clock, Eye,
  Plus, Calendar, ArrowRight, Zap, RefreshCw,
  X, Lock, Upload
} from 'lucide-react';

export default function CreatorStudioView() {
  const [overview, setOverview] = useState(null);
  const [videos, setVideos] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [activeCluster, setActiveCluster] = useState('all');
  const [activeIdeaTab, setActiveIdeaTab] = useState('backlog');
  const [loading, setLoading] = useState(true);

  // Drawer / Modals state
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [topicSeed, setTopicSeed] = useState('');
  const [generatedIdeas, setGeneratedIdeas] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [showIngestModal, setShowIngestModal] = useState(false);
  const [ingestFormat, setIngestFormat] = useState('json');
  const [ingestText, setIngestText] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchData = useCallback(async () => {
    try {
      const [overviewRes, videosRes, ideasRes] = await Promise.all([
        fetch('/api/creator/overview', { credentials: 'include' }),
        fetch(`/api/creator/videos${activeCluster !== 'all' ? `?cluster=${encodeURIComponent(activeCluster)}` : ''}`, { credentials: 'include' }),
        fetch('/api/creator/ideas', { credentials: 'include' })
      ]);
      if (overviewRes.ok) setOverview(await overviewRes.json());
      if (videosRes.ok) setVideos(await videosRes.json());
      if (ideasRes.ok) setIdeas(await ideasRes.json());
    } catch (err) {
      console.error('Failed to load creator studio telemetry', err);
    } finally {
      setLoading(false);
    }
  }, [activeCluster]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRecluster = async () => {
    try {
      const res = await fetch('/api/creator/cluster', { method: 'POST', credentials: 'include' });
      if (res.ok) {
        showToast('K-Means 4-Quadrant clustering completed');
        fetchData();
      }
    } catch {
      showToast('Clustering failed', 'error');
    }
  };

  const handleGenerateIdeas = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/creator/ideas/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ topic_seed: topicSeed })
      });
      if (res.ok) {
        const data = await res.json();
        setGeneratedIdeas(data);
      }
    } catch {
      showToast('Ideation generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveGeneratedIdea = async (idea) => {
    try {
      const res = await fetch('/api/creator/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: idea.title,
          format_type: idea.format_type,
          energy_points: idea.energy_points,
          hook_variations: idea.hook_variations,
          title_variations: idea.title_variations,
          narrative_outline: idea.narrative_outline,
          status: 'backlog'
        })
      });
      if (res.ok) {
        showToast(`Idea saved to Kanban: ${idea.title.slice(0, 30)}...`);
        fetchData();
      }
    } catch {
      showToast('Failed to save idea', 'error');
    }
  };

  const handleInjectTimeline = async (ideaId) => {
    try {
      const res = await fetch(`/api/creator/ideas/${ideaId}/inject-timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({})
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Scheduled in Circadian Timeline for ${data.scheduled_date} (${data.energy_points} EP)`);
        setSelectedIdea(null);
        fetchData();
      }
    } catch {
      showToast('Timeline injection failed', 'error');
    }
  };

  const handleMoveStatus = async (ideaId, newStatus) => {
    try {
      const res = await fetch(`/api/creator/ideas/${ideaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchData();
      }
    } catch {
      showToast('Failed to update idea status', 'error');
    }
  };

  const handleIngest = async () => {
    try {
      const payload = ingestFormat === 'json'
        ? { format: 'json', csv_text: ingestText }
        : { format: 'csv', csv_text: ingestText };
      const res = await fetch('/api/creator/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const d = await res.json();
        showToast(`Ingested ${d.result?.inserted || 0} new, updated ${d.result?.updated || 0} records.`);
        setShowIngestModal(false);
        setIngestText('');
        fetchData();
      } else {
        const err = await res.json();
        showToast(err.detail || 'Ingestion failed', 'error');
      }
    } catch (e) {
      showToast('Parse error: ' + e.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="view-content">
        <div className="skeleton skeleton-card" style={{ height: 160 }} />
        <div className="skeleton skeleton-card" style={{ height: 340 }} />
      </div>
    );
  }

  const clusters = [
    { id: 'all', label: 'All Quadrants', count: overview?.total_videos || 0, color: 'var(--label-primary)' },
    { id: 'Evergreen Anchors', label: 'Evergreen Anchors', count: overview?.cluster_breakdown?.['Evergreen Anchors'] || 0, color: 'var(--apple-green)' },
    { id: 'Viral Velocity Hits', label: 'Viral Velocity Hits', count: overview?.cluster_breakdown?.['Viral Velocity Hits'] || 0, color: 'var(--apple-blue)' },
    { id: 'Community Niche Builders', label: 'Community Builders', count: overview?.cluster_breakdown?.['Community Niche Builders'] || 0, color: 'var(--apple-purple)' },
    { id: 'Underperforming Drags', label: 'Retention Drags', count: overview?.cluster_breakdown?.['Underperforming Drags'] || 0, color: 'var(--apple-orange)' }
  ];

  const kanbanColumns = [
    { id: 'backlog', label: 'Ideation Backlog' },
    { id: 'scripting', label: 'Scripting & Hooks' },
    { id: 'scheduled', label: 'Timeline Scheduled' },
    { id: 'produced', label: 'Produced & Published' }
  ];

  return (
    <div className="view-content">
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 9999,
          padding: '12px 20px', borderRadius: 'var(--radius-sm)',
          background: toast.type === 'error' ? '#DA373C' : '#1F7A3F',
          color: '#ffffff', fontWeight: 600, fontSize: 'var(--text-subheadline)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.45)'
        }}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="timeline-header-wrap">
        <div>
          <div className="timeline-header-subtitle">INTELLIGENCE SUITE</div>
          <h1 className="timeline-header-title">Creator Studio</h1>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <button className="btn-primary" onClick={() => setShowGenerateModal(true)}>
            <Sparkles size={14} /> Cognitive Ideator
          </button>
          <button className="btn-secondary" onClick={() => setShowIngestModal(true)}>
            <Upload size={14} /> Ingest Telemetry
          </button>
          <button className="btn-secondary" onClick={handleRecluster} title="Re-run K-Means 4-Quadrant Clustering">
            <RefreshCw size={14} /> Cluster
          </button>
        </div>
      </div>

      {/* Channel Overview Metrics */}
      <div className="metric-ring-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 'var(--space-5)' }}>
        <div className="metric-ring-card">
          <Eye size={20} style={{ color: 'var(--apple-blue)', marginBottom: 8 }} />
          <div className="metric-ring-label">Total Channel Views</div>
          <div className="metric-ring-value" style={{ color: 'var(--apple-blue)' }}>
            {(overview?.total_views || 0).toLocaleString()}
          </div>
          <span className="tag-chip" style={{ marginTop: 6 }}>{overview?.total_videos || 0} Videos Analyzed</span>
        </div>

        <div className="metric-ring-card">
          <TrendingUp size={20} style={{ color: 'var(--apple-green)', marginBottom: 8 }} />
          <div className="metric-ring-label">Average Percentage Viewed</div>
          <div className="metric-ring-value" style={{ color: 'var(--apple-green)' }}>
            {overview?.avg_apv || 0}%
          </div>
          <span className="tag-chip tag-green" style={{ marginTop: 6 }}>30s Retention: {overview?.retention_curve?.[5]?.retention_pct || 65}%</span>
        </div>

        <div className="metric-ring-card">
          <Zap size={20} style={{ color: 'var(--apple-orange)', marginBottom: 8 }} />
          <div className="metric-ring-label">Impressions CTR</div>
          <div className="metric-ring-value" style={{ color: 'var(--apple-orange)' }}>
            {overview?.avg_ctr || 0}%
          </div>
          <span className="tag-chip" style={{ marginTop: 6 }}>Baseline Plateau: High</span>
        </div>

        <div className="metric-ring-card">
          <Clock size={20} style={{ color: 'var(--apple-purple)', marginBottom: 8 }} />
          <div className="metric-ring-label">Estimated AdSense RPM</div>
          <div className="metric-ring-value" style={{ color: 'var(--apple-purple)' }}>
            ${(overview?.est_revenue || 0).toLocaleString()}
          </div>
          <span className="tag-chip tag-blue" style={{ marginTop: 6 }}>{overview?.total_watch_time_hours || 0} hrs Watch Time</span>
        </div>
      </div>

      {/* Video Performance 4-Quadrant Matrix Bar */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <div>
            <div className="card-title">Algorithmic Content Clustering (K-Means)</div>
            <div className="card-subtitle">
              Normalized 4-vector Euclidean space categorization: CTR, APV, log(views), and comment engagement
            </div>
          </div>
        </div>

        <div className="segmented-control" style={{ marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
          {clusters.map(c => (
            <button
              key={c.id}
              className={`segmented-option ${activeCluster === c.id ? 'active' : ''}`}
              onClick={() => setActiveCluster(c.id)}
            >
              <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', backgroundColor: c.color, marginRight: 6 }} />
              {c.label} ({c.count})
            </button>
          ))}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>Video Title</th>
                <th>Quadrant</th>
                <th>Views</th>
                <th>CTR</th>
                <th>APV</th>
                <th>Watch Time</th>
              </tr>
            </thead>
            <tbody>
              {videos.map(v => (
                <tr key={v.id}>
                  <td style={{ fontWeight: 600, maxWidth: 360 }}>{v.title}</td>
                  <td>
                    <span className="tag-chip" style={{
                      borderColor: v.cluster_category === 'Evergreen Anchors' ? 'var(--apple-green)' :
                        v.cluster_category === 'Viral Velocity Hits' ? 'var(--apple-blue)' :
                        v.cluster_category === 'Community Niche Builders' ? 'var(--apple-purple)' : 'var(--apple-orange)'
                    }}>
                      {v.cluster_category}
                    </span>
                  </td>
                  <td>{(v.views || 0).toLocaleString()}</td>
                  <td>{v.ctr}%</td>
                  <td>{v.average_percentage_viewed}%</td>
                  <td>{v.watch_time_hours} hrs</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Content Ideas Kanban Board */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Cognitive Content Pipeline</div>
            <div className="card-subtitle">
              Dynamic Energy Point (EP) assignments with Bi-LSTM capacity protection
            </div>
          </div>
          <button className="btn-primary" onClick={() => setShowGenerateModal(true)}>
            <Plus size={14} /> New Concept
          </button>
        </div>

        {/* Tab switcher */}
        <div className="segmented-control" style={{ marginBottom: 'var(--space-4)' }}>
          {kanbanColumns.map(col => {
            const count = ideas.filter(i => i.status === col.id).length;
            return (
              <button
                key={col.id}
                className={`segmented-option ${activeIdeaTab === col.id ? 'active' : ''}`}
                onClick={() => setActiveIdeaTab(col.id)}
              >
                {col.label} ({count})
              </button>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: 'var(--space-4)' }}>
          {ideas.filter(i => i.status === activeIdeaTab).map(idea => {
            const ep = idea.energy_points || 3;
            const epColor = ep <= 3 ? 'var(--apple-green)' : ep <= 6 ? 'var(--apple-orange)' : 'var(--apple-red)';
            const strainLabel = ep <= 3 ? 'Low Strain (1-3 EP)' : ep <= 6 ? 'Mid Strain (4-6 EP)' : 'High Strain (7-10 EP)';

            return (
              <div key={idea.id} className="sparkline-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <span className="tag-chip" style={{ color: epColor, borderColor: epColor, fontWeight: 700 }}>
                      <Zap size={11} style={{ marginRight: 4 }} /> {idea.energy_points} EP · {strainLabel}
                    </span>
                    <span className="tag-chip">{idea.format_type}</span>
                  </div>
                  <h3 style={{ fontSize: 'var(--text-headline)', fontWeight: 600, color: 'var(--label-primary)', marginBottom: 8 }}>
                    {idea.title}
                  </h3>
                  <p style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)', lineHeight: 1.4, marginBottom: 12 }}>
                    {idea.narrative_outline ? idea.narrative_outline.slice(0, 110) + '...' : 'No outline generated yet.'}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--separator)' }}>
                  <button
                    className="btn-link"
                    onClick={() => setSelectedIdea(idea)}
                    style={{ padding: 0, fontSize: 'var(--text-footnote)' }}
                  >
                    View Hooks & Script <ArrowRight size={12} style={{ marginLeft: 4 }} />
                  </button>

                  <div style={{ display: 'flex', gap: 6 }}>
                    {activeIdeaTab !== 'scripting' && (
                      <button className="btn-secondary" style={{ padding: '4px 8px', fontSize: 'var(--text-micro)' }}
                        onClick={() => handleMoveStatus(idea.id, 'scripting')}>
                        To Scripting
                      </button>
                    )}
                    {activeIdeaTab !== 'scheduled' && (
                      <button className="btn-secondary" style={{ padding: '4px 8px', fontSize: 'var(--text-micro)' }}
                        onClick={() => handleInjectTimeline(idea.id)}>
                        <Calendar size={11} /> Schedule
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {ideas.filter(i => i.status === activeIdeaTab).length === 0 && (
            <div style={{ gridColumn: '1 / -1', padding: '40px 20px', textAlign: 'center', color: 'var(--label-secondary)' }}>
              No ideas in this column. Use Cognitive Ideator to generate fresh concepts.
            </div>
          )}
        </div>
      </div>

      {/* Script & Hook Slide-out Sheet / Modal */}
      {selectedIdea && (
        <FocusTrap focusTrapOptions={{ allowOutsideClick: true, escapeDeactivates: true, onDeactivate: () => setSelectedIdea(null) }}>
          <div className="auth-overlay" onClick={() => setSelectedIdea(null)}>
            <div
              className="auth-container"
              role="dialog"
              aria-modal="true"
              aria-label={selectedIdea.title}
              onClick={e => e.stopPropagation()}
              style={{ maxWidth: 640 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <span className="tag-chip" style={{ color: 'var(--apple-blue)', marginBottom: 4 }}>
                    {selectedIdea.format_type.toUpperCase()} · {selectedIdea.energy_points} EP
                  </span>
                  <h2 style={{ fontSize: 'var(--text-title-3)', fontWeight: 700 }}>{selectedIdea.title}</h2>
                </div>
                <button type="button" className="discord-icon-button" aria-label="Close" onClick={() => setSelectedIdea(null)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

            {/* A/B 3-Second Hook Matrix */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 'var(--text-footnote)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--label-secondary)', marginBottom: 8 }}>
                3-Second Hook Matrix (A/B Variations)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(selectedIdea.hook_variations || []).map((h, i) => (
                  <div key={i} className="inset-group" style={{ margin: 0, padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontWeight: 700, fontSize: 'var(--text-caption)', color: 'var(--apple-blue)' }}>
                        {h.archetype || `Hook Variation ${i + 1}`}
                      </span>
                      {h.delivery_tip && (
                        <span style={{ fontSize: 'var(--text-micro)', color: 'var(--label-tertiary)' }}>
                          {h.delivery_tip}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-primary)', fontStyle: 'italic' }}>
                      "{h.script}"
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Title Variations */}
            {selectedIdea.title_variations && selectedIdea.title_variations.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 'var(--text-footnote)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--label-secondary)', marginBottom: 8 }}>
                  Title Engineering (&lt; 55 Characters)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {selectedIdea.title_variations.map((t, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--system-fill)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--text-caption)' }}>
                      <span>{t}</span>
                      <span className="tag-chip">{t.length} chars</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Narrative Outline */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 'var(--text-footnote)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--label-secondary)', marginBottom: 8 }}>
                Shooting Run-Down & Timeline Milestones
              </div>
              <pre style={{
                background: 'var(--system-fill)', padding: 12, borderRadius: 'var(--radius-sm)',
                fontFamily: 'var(--font-mono)', fontSize: 'var(--text-caption)', whiteSpace: 'pre-wrap', lineHeight: 1.5
              }}>
                {selectedIdea.narrative_outline}
              </pre>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => setSelectedIdea(null)}>Close</button>
              <button type="button" className="btn-primary" onClick={() => handleInjectTimeline(selectedIdea.id)}>
                <Calendar size={14} /> Inject into Circadian Timeline
              </button>
            </div>
            </div>
          </div>
        </FocusTrap>
      )}

      {/* Cognitive Ideation Modal */}
      {showGenerateModal && (
        <FocusTrap focusTrapOptions={{ allowOutsideClick: true, escapeDeactivates: true, onDeactivate: () => setShowGenerateModal(false) }}>
          <div className="auth-overlay" onClick={() => setShowGenerateModal(false)}>
            <div
              className="auth-container"
              role="dialog"
              aria-modal="true"
              aria-label="Cognitive Content Ideator"
              onClick={e => e.stopPropagation()}
              style={{ maxWidth: 680 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h2 style={{ fontSize: 'var(--text-title-3)', fontWeight: 700 }}>Cognitive Content Ideator</h2>
                  <p style={{ fontSize: 'var(--text-footnote)', color: 'var(--label-secondary)' }}>
                    Generates formats paced by current Bi-LSTM cognitive capacity load
                  </p>
                </div>
                <button type="button" className="discord-icon-button" aria-label="Close" onClick={() => setShowGenerateModal(false)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

            <div style={{ marginBottom: 16 }}>
              <label className="form-label" style={{ marginBottom: 6, display: 'block', fontSize: 'var(--text-caption)', fontWeight: 600 }}>
                Seed Topic or Content Angle
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="auth-field"
                  style={{ flex: 1 }}
                  placeholder="e.g. Self-Hosting Edge AI on Apple Silicon"
                  value={topicSeed}
                  onChange={e => setTopicSeed(e.target.value)}
                />
                <button className="btn-primary" onClick={handleGenerateIdeas} disabled={generating}>
                  {generating ? <RefreshCw size={14} className="spin-animation" /> : <Sparkles size={14} />}
                  Synthesize
                </button>
              </div>
            </div>

            {/* Pacing status banner */}
            {generatedIdeas?.pacing && (
              <div className="auth-setup-banner" style={{
                background: generatedIdeas.pacing.is_protective_active ? 'rgba(255, 149, 0, 0.12)' : 'rgba(52, 199, 89, 0.12)',
                borderColor: generatedIdeas.pacing.is_protective_active ? 'rgba(255, 149, 0, 0.3)' : 'rgba(52, 199, 89, 0.3)',
                color: generatedIdeas.pacing.is_protective_active ? 'var(--apple-orange)' : 'var(--apple-green)'
              }}>
                <Zap size={14} />
                <span>{generatedIdeas.pacing.pacing_message}</span>
              </div>
            )}

            {/* Generated candidate list */}
            {generatedIdeas?.ideas && (
              <div style={{ maxHeight: 380, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
                {generatedIdeas.ideas.map((item, idx) => (
                  <div key={idx} className="sparkline-card" style={{ opacity: item.is_locked ? 0.6 : 1.0, padding: '14px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <div>
                        <span className="tag-chip" style={{ marginRight: 6 }}>{item.format_type.toUpperCase()}</span>
                        <span className="tag-chip tag-blue">{item.energy_points} EP</span>
                      </div>
                      {item.is_locked ? (
                        <span className="status-pill locked"><Lock size={10} /> Locked by Pacing</span>
                      ) : (
                        <button className="btn-primary" style={{ padding: '4px 10px', fontSize: 'var(--text-caption)' }}
                          onClick={() => handleSaveGeneratedIdea(item)}>
                          Save to Kanban
                        </button>
                      )}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 'var(--text-subheadline)', marginBottom: 4 }}>
                      {item.title}
                    </div>
                    {item.lock_reason && (
                      <div style={{ fontSize: 'var(--text-micro)', color: 'var(--apple-orange)', marginTop: 4 }}>
                        {item.lock_reason}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            </div>
          </div>
        </FocusTrap>
      )}

      {/* Ingestion Modal */}
      {showIngestModal && (
        <FocusTrap focusTrapOptions={{ allowOutsideClick: true, escapeDeactivates: true, onDeactivate: () => setShowIngestModal(false) }}>
          <div className="auth-overlay" onClick={() => setShowIngestModal(false)}>
            <div
              className="auth-container"
              role="dialog"
              aria-modal="true"
              aria-label="Ingest YouTube Telemetry"
              onClick={e => e.stopPropagation()}
              style={{ maxWidth: 560 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: 'var(--text-title-3)', fontWeight: 700 }}>Ingest YouTube Telemetry</h2>
                <button type="button" className="discord-icon-button" aria-label="Close" onClick={() => setShowIngestModal(false)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            <div className="segmented-control" style={{ marginBottom: 16 }}>
              <button className={`segmented-option ${ingestFormat === 'json' ? 'active' : ''}`}
                onClick={() => setIngestFormat('json')}>JSON</button>
              <button className={`segmented-option ${ingestFormat === 'csv' ? 'active' : ''}`}
                onClick={() => setIngestFormat('csv')}>CSV</button>
            </div>
            <textarea
              className="auth-field"
              rows={8}
              placeholder={ingestFormat === 'json'
                ? '[{"video_id":"yt_sample","title":"My Video","views":25000,"ctr":8.5,"average_percentage_viewed":55.0,"watch_time_hours":1200.0}]'
                : 'video_id,title,views,ctr,average_percentage_viewed,watch_time_hours\nyt_sample,My Video,25000,8.5,55.0,1200.0'}
              value={ingestText}
              onChange={e => setIngestText(e.target.value)}
              style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-caption)', width: '100%', marginBottom: 16 }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-secondary" onClick={() => setShowIngestModal(false)}>Cancel</button>
              <button type="button" className="btn-primary" onClick={handleIngest} disabled={!ingestText.trim()}>
                Import & Re-Cluster
              </button>
            </div>
            </div>
          </div>
        </FocusTrap>
      )}
    </div>
  );
}
