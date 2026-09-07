import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Shield, 
  MessageSquare, 
  Search, 
  Sliders, 
  CheckCircle, 
  AlertTriangle, 
  FileText, 
  Copy, 
  Check, 
  BrainCircuit,
  Lock
} from 'lucide-react';

export default function AIHubView({ burnoutData, onRefreshBurnout, onInjectTasks }) {
  const [subTab, setSubTab] = useState('burnout'); // burnout, dprag, socratic, tone

  // DP-RAG states
  const [ragQuery, setRagQuery] = useState("What are the contractor's non-disclosure obligations regarding third-party cloud AI?");
  const [epsilon, setEpsilon] = useState(1.0);
  const [ragLoading, setRagLoading] = useState(false);
  const [ragResults, setRagResults] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocContent, setNewDocContent] = useState('');
  const [showAddDoc, setShowAddDoc] = useState(false);

  // Socratic Scoping states
  const [projectBrief, setProjectBrief] = useState("Client needs an offline-first financial dashboard with automated invoice tracking and GDPR compliance export by next Friday.");
  const [socraticLoading, setSocraticLoading] = useState(false);
  const [socraticAnalysis, setSocraticAnalysis] = useState(null);
  const [injectedSuccess, setInjectedSuccess] = useState(false);

  // Tone Guard states
  const [draftMessage, setDraftMessage] = useState("As per my last email, I already told you that this is out of scope. I cannot keep doing extra work for free!");
  const [toneLoading, setToneLoading] = useState(false);
  const [toneResult, setToneResult] = useState(null);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  useEffect(() => {
    fetch('/api/rag/documents')
      .then(res => res.json())
      .then(data => setDocuments(data))
      .catch(err => console.error(err));
  }, []);

  const handleRunRAG = async () => {
    if (!ragQuery.trim()) return;
    setRagLoading(true);
    try {
      const res = await fetch('/api/rag/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: ragQuery, epsilon: parseFloat(epsilon), top_k: 3 })
      });
      const data = await res.json();
      setRagResults(data);
    } catch (e) {
      console.error(e);
    } finally {
      setRagLoading(false);
    }
  };

  const handleCreateDocument = async () => {
    if (!newDocTitle || !newDocContent) return;
    try {
      await fetch('/api/rag/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newDocTitle, content: newDocContent, is_nda: 1 })
      });
      setNewDocTitle('');
      setNewDocContent('');
      setShowAddDoc(false);
      const res = await fetch('/api/rag/documents');
      const data = await res.json();
      setDocuments(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRunSocratic = async () => {
    if (!projectBrief.trim()) return;
    setSocraticLoading(true);
    setInjectedSuccess(false);
    try {
      const res = await fetch('/api/socratic/decompose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_brief: projectBrief })
      });
      const data = await res.json();
      setSocraticAnalysis(data);
    } catch (e) {
      console.error(e);
    } finally {
      setSocraticLoading(false);
    }
  };

  const handleInjectSocraticTasks = async (target) => {
    if (!socraticAnalysis?.decomposed_tasks) return;
    try {
      await fetch('/api/socratic/inject-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: socraticAnalysis.decomposed_tasks,
          target: target,
          start_date: "2026-09-04"
        })
      });
      setInjectedSuccess(true);
      if (onInjectTasks) onInjectTasks();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRunToneGuard = async () => {
    if (!draftMessage.trim()) return;
    setToneLoading(true);
    try {
      const res = await fetch('/api/tone/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft_message: draftMessage, client_name: "Helena" })
      });
      const data = await res.json();
      setToneResult(data);
    } catch (e) {
      console.error(e);
    } finally {
      setToneLoading(false);
    }
  };

  const handleCopyRewrite = () => {
    if (toneResult?.suggested_rewrite) {
      navigator.clipboard.writeText(toneResult.suggested_rewrite);
      setCopiedRewrite(true);
      setTimeout(() => setCopiedRewrite(false), 2000);
    }
  };

  return (
    <div className="view-content animate-fade-in">
      {/* Clean Flat Subtabs */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginBottom: '20px',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: '10px',
        overflowX: 'auto'
      }}>
        {[
          { id: 'burnout', label: 'Burnout Radar', icon: Activity },
          { id: 'dprag', label: 'DP-RAG Vault', icon: Lock },
          { id: 'socratic', label: 'Project Scoper', icon: BrainCircuit },
          { id: 'tone', label: 'Tone Guard', icon: MessageSquare }
        ].map(t => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              id={`subtab-${t.id}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-xs)',
                fontSize: '12px',
                fontWeight: '500',
                background: active ? 'var(--bg-subtle)' : 'transparent',
                color: active ? '#ffffff' : 'var(--text-secondary)',
                border: active ? '1px solid var(--border-medium)' : '1px solid transparent',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Bi-LSTM BURNOUT RADAR */}
      {subTab === 'burnout' && (
        <div className="animate-fade-in">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '600' }}>
                Continuous Burnout Prediction
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                PyTorch 2-layer Bi-LSTM with rolling 14-day temporal telemetry & SHAP attribution.
              </p>
            </div>
            <button className="btn-secondary" onClick={onRefreshBurnout} style={{ padding: '6px 12px', fontSize: '11px' }}>
              <span>Recalculate</span>
            </button>
          </div>

          <div className="dashboard-grid" style={{ marginBottom: '16px' }}>
            {/* Risk Card */}
            <div className="card">
              <span className="metric-label">Burnout Probability (r)</span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '6px' }}>
                <div style={{
                  fontSize: '36px',
                  fontWeight: '700',
                  color: burnoutData?.warning_level === 'alert' ? '#ef4444' : burnoutData?.warning_level === 'warning' ? '#f59e0b' : '#10b981'
                }}>
                  {burnoutData?.risk_score !== undefined ? (burnoutData.risk_score * 100).toFixed(1) : '14.0'}%
                </div>
                <span className="badge-pill" style={{
                  background: burnoutData?.warning_level === 'alert' ? '#2d1414' : burnoutData?.warning_level === 'warning' ? '#2c2010' : '#0e271f',
                  color: burnoutData?.warning_level === 'alert' ? '#ef4444' : burnoutData?.warning_level === 'warning' ? '#f59e0b' : '#10b981',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}>
                  {burnoutData?.warning_level || 'Normal'}
                </span>
              </div>

              <div style={{ marginTop: '10px', fontSize: '12px', lineHeight: '1.5', color: 'var(--text-secondary)' }}>
                {burnoutData?.natural_language_explanation || "Behavioral patterns indicate stable cognitive workload with regular restorative pauses."}
              </div>
            </div>

            {/* Recommendations */}
            <div className="card">
              <span className="metric-label">CPL Protocols</span>
              <ul style={{ marginTop: '10px', listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(burnoutData?.recommendations || [
                  "Schedule 25-minute afternoon cognitive pause",
                  "Maintain context switch boundaries"
                ]).map((rec, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '12px', color: 'var(--text-primary)' }}>
                    <CheckCircle size={13} color="var(--solid-coral)" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* SHAP Feature Attributions Breakdown - Solid Colors */}
          <div className="card" style={{ marginBottom: '16px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '12px' }}>
              SHAP Feature Attribution (6 Telemetry Features)
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {burnoutData?.attributions && Object.entries(burnoutData.attributions).map(([key, item]) => (
                <div key={key}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                    <span style={{ fontWeight: '600', color: 'var(--solid-coral)' }}>{item.percentage}%</span>
                  </div>
                  <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${item.percentage}%`,
                      height: '100%',
                      background: 'var(--solid-coral)',
                      borderRadius: '3px'
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 14-Day Trajectory Curve - Solid Flat Bars */}
          <div className="card" style={{ marginBottom: '16px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '10px' }}>
              14-Day Burnout Trajectory (Figure 5.2)
            </h4>
            <div style={{ display: 'flex', alignItems: 'flex-end', height: '110px', gap: '6px', padding: '8px 0' }}>
              {(burnoutData?.["14_day_trajectory"] || []).map((step, idx) => {
                const heightPct = Math.max(12, Math.min(100, step.score * 100));
                const isCritical = step.score >= 0.70;
                const isWarning = step.score >= 0.50;
                return (
                  <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                    <div 
                      title={`Day ${step.day}: ${(step.score * 100).toFixed(1)}%`}
                      style={{
                        width: '100%',
                        height: `${heightPct}%`,
                        background: isCritical ? '#ef4444' : isWarning ? '#f59e0b' : 'var(--solid-blue)',
                        borderRadius: '2px'
                      }} 
                    />
                    <span style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {step.day}
                    </span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px', marginTop: '4px' }}>
              <span>Day 1 (Healthy)</span>
              <span style={{ color: '#f59e0b' }}>Warning (0.50)</span>
              <span style={{ color: '#ef4444' }}>Alert (0.70)</span>
              <span>Day 14 (Peak)</span>
            </div>
          </div>

          {/* Model Benchmark Table (Table 5.3) */}
          <div className="card">
            <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '10px' }}>
              Model Benchmark Performance
            </h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '6px' }}>Model</th>
                  <th style={{ padding: '6px' }}>F1-Score</th>
                  <th style={{ padding: '6px' }}>Precision</th>
                  <th style={{ padding: '6px' }}>Recall</th>
                  <th style={{ padding: '6px' }}>AUC-ROC</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', fontWeight: '600', color: 'var(--solid-coral)' }}>
                  <td style={{ padding: '8px 6px' }}>Bi-LSTM (Luminia)</td>
                  <td style={{ padding: '8px 6px' }}>0.91</td>
                  <td style={{ padding: '8px 6px' }}>0.90</td>
                  <td style={{ padding: '8px 6px' }}>0.92</td>
                  <td style={{ padding: '8px 6px' }}>0.91</td>
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                  <td style={{ padding: '8px 6px' }}>SVM-RBF [4]</td>
                  <td style={{ padding: '8px 6px' }}>0.84</td>
                  <td style={{ padding: '8px 6px' }}>0.83</td>
                  <td style={{ padding: '8px 6px' }}>0.85</td>
                  <td style={{ padding: '8px 6px' }}>0.84</td>
                </tr>
                <tr style={{ color: 'var(--text-muted)' }}>
                  <td style={{ padding: '8px 6px' }}>Random Forest</td>
                  <td style={{ padding: '8px 6px' }}>0.79</td>
                  <td style={{ padding: '8px 6px' }}>0.77</td>
                  <td style={{ padding: '8px 6px' }}>0.81</td>
                  <td style={{ padding: '8px 6px' }}>0.79</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. DP-RAG KNOWLEDGE VAULT */}
      {subTab === 'dprag' && (
        <div className="animate-fade-in">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '600' }}>
                DP-RAG Knowledge Vault
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Differentially private local retrieval using Grislain's Exponential Mechanism.
              </p>
            </div>

            <button 
              className="btn-secondary" 
              onClick={() => setShowAddDoc(!showAddDoc)}
              style={{ padding: '6px 10px', fontSize: '11px' }}
            >
              <FileText size={13} />
              <span>{showAddDoc ? 'Close' : 'Add Document'}</span>
            </button>
          </div>

          {showAddDoc && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <input 
                type="text" 
                placeholder="Document Title" 
                value={newDocTitle} 
                onChange={e => setNewDocTitle(e.target.value)}
                style={{ width: '100%', marginBottom: '8px' }}
              />
              <textarea 
                placeholder="Paste confidential text..." 
                rows={3}
                value={newDocContent} 
                onChange={e => setNewDocContent(e.target.value)}
                style={{ width: '100%', marginBottom: '8px' }}
              />
              <button className="btn-primary" onClick={handleCreateDocument}>
                Store Locally
              </button>
            </div>
          )}

          {/* Epsilon Slider */}
          <div className="card" style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                <Sliders size={14} color="var(--solid-coral)" />
                <span>Privacy Parameter (ε):</span>
                <span style={{ fontWeight: '700', color: 'var(--solid-coral)' }}>{epsilon}</span>
              </div>
              <span className="meta-tag">
                {epsilon <= 0.5 ? "Ultra-High Privacy" : epsilon <= 1.0 ? "Strong DP (Standard)" : "Permissive"}
              </span>
            </div>

            <input 
              type="range" 
              min="0.5" 
              max="4.0" 
              step="0.5" 
              value={epsilon} 
              onChange={e => setEpsilon(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--solid-coral)' }}
            />
          </div>

          {/* Search Query */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input 
              type="text" 
              value={ragQuery} 
              onChange={e => setRagQuery(e.target.value)} 
              placeholder="Search local documents..."
              style={{ flex: 1 }}
              onKeyDown={e => e.key === 'Enter' && handleRunRAG()}
            />
            <button className="btn-primary" onClick={handleRunRAG} disabled={ragLoading}>
              <Search size={14} />
              <span>{ragLoading ? 'Searching...' : 'Search'}</span>
            </button>
          </div>

          {/* Query Output */}
          {ragResults && (
            <div className="card" style={{ marginBottom: '16px', borderLeft: '3px solid var(--solid-coral)' }}>
              <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Shield size={14} color="var(--solid-coral)" />
                <span>Local Synthesized Result</span>
              </h4>
              <p style={{ fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-line', color: 'var(--text-primary)', marginBottom: '10px' }}>
                {ragResults.synthesized_answer}
              </p>

              <div style={{ display: 'flex', gap: '8px', fontSize: '11px', borderTop: '1px solid var(--border-subtle)', paddingTop: '8px' }}>
                <span className="meta-tag">ε: {ragResults.privacy_stats.epsilon}</span>
                <span className="meta-tag">Fidelity: {ragResults.privacy_stats.fidelity_to_unperturbed}%</span>
                <span className="meta-tag" style={{ color: 'var(--solid-green)' }}>Cloud Transit: 0 B</span>
              </div>
            </div>
          )}

          {/* Documents */}
          <div className="card">
            <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '8px' }}>
              Local Documents ({documents.length})
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {documents.map(doc => (
                <div key={doc.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', background: 'var(--bg-input)', borderRadius: 'var(--radius-xs)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                    <FileText size={14} color="var(--solid-blue)" />
                    <span>{doc.title}</span>
                  </div>
                  {doc.is_nda ? <span className="meta-tag" style={{ color: 'var(--solid-green)' }}>NDA</span> : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. SOCRATIC PROJECT SCOPING */}
      {subTab === 'socratic' && (
        <div className="animate-fade-in">
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600' }}>
              Socratic Project Scoper
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Diagnostic brief analysis to prevent scope creep and generate schedule deliverables.
            </p>
          </div>

          <div className="card" style={{ marginBottom: '16px' }}>
            <textarea 
              rows={3} 
              value={projectBrief} 
              onChange={e => setProjectBrief(e.target.value)}
              placeholder="Paste raw client brief..."
              style={{ width: '100%', marginBottom: '10px' }}
            />
            <button className="btn-primary" onClick={handleRunSocratic} disabled={socraticLoading}>
              <BrainCircuit size={14} />
              <span>{socraticLoading ? 'Analyzing...' : 'Decompose Brief'}</span>
            </button>
          </div>

          {socraticAnalysis && (
            <div className="animate-fade-in">
              <div className="dashboard-grid" style={{ marginBottom: '16px' }}>
                <div className="card">
                  <h4 style={{ fontSize: '13px', fontWeight: '600', color: 'var(--solid-amber)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <AlertTriangle size={13} />
                    <span>Missing Specs ({socraticAnalysis.identified_gaps.length})</span>
                  </h4>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px' }}>
                    {socraticAnalysis.identified_gaps.map((gap, i) => (
                      <li key={i} style={{ color: 'var(--text-secondary)' }}>• {gap}</li>
                    ))}
                  </ul>
                </div>

                <div className="card">
                  <h4 style={{ fontSize: '13px', fontWeight: '600', color: 'var(--solid-blue)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <MessageSquare size={13} />
                    <span>Clarifications for Client</span>
                  </h4>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px' }}>
                    {socraticAnalysis.socratic_inquiries.map((q, i) => (
                      <li key={i} style={{ color: 'var(--text-secondary)' }}>• "{q}"</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '600' }}>
                    Decomposed Milestones (~{socraticAnalysis.total_estimated_hours}h)
                  </h4>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button 
                      className="btn-primary" 
                      onClick={() => handleInjectSocraticTasks('timeline')}
                      style={{ padding: '5px 10px', fontSize: '11px' }}
                    >
                      <span>Add to Timeline</span>
                    </button>
                    <button 
                      className="btn-secondary" 
                      onClick={() => handleInjectSocraticTasks('inbox')}
                      style={{ padding: '5px 10px', fontSize: '11px' }}
                    >
                      <span>Send to Inbox</span>
                    </button>
                  </div>
                </div>

                {injectedSuccess && (
                  <div style={{ padding: '6px 10px', background: 'var(--solid-green-subtle)', color: 'var(--solid-green)', borderRadius: 'var(--radius-xs)', marginBottom: '10px', fontSize: '12px' }}>
                    ✓ Tasks added to schedule.
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {socraticAnalysis.decomposed_tasks.map((task, idx) => (
                    <div key={idx} style={{ background: 'var(--bg-input)', padding: '10px 12px', borderRadius: 'var(--radius-xs)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '500', marginBottom: '4px' }}>
                        <span>{task.title}</span>
                        <span style={{ color: 'var(--solid-coral)' }}>{task.estimated_hours}h</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {task.subtasks.map(st => (
                          <span key={st.id} className="meta-tag">
                            ☐ {st.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. EMOTIONAL TONE GUARD */}
      {subTab === 'tone' && (
        <div className="animate-fade-in" style={{ maxWidth: '680px', margin: '0 auto' }}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600' }}>
              Emotional Tone Guard
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Analyzes drafts for friction or frustration and provides calm, boundary-preserving rewrites.
            </p>
          </div>

          <div className="card" style={{ marginBottom: '16px' }}>
            <textarea 
              rows={3} 
              value={draftMessage} 
              onChange={e => setDraftMessage(e.target.value)}
              placeholder="Type draft message..."
              style={{ width: '100%', marginBottom: '10px' }}
            />
            <button className="btn-primary" onClick={handleRunToneGuard} disabled={toneLoading}>
              <MessageSquare size={14} />
              <span>{toneLoading ? 'Analyzing...' : 'Analyze & Rewrite'}</span>
            </button>
          </div>

          {toneResult && (
            <div className="animate-fade-in">
              <div className="dashboard-grid" style={{ marginBottom: '16px' }}>
                <div className="card">
                  <span className="metric-label">Tone Rating</span>
                  <div style={{
                    fontSize: '18px',
                    fontWeight: '700',
                    marginTop: '4px',
                    color: toneResult.friction_risk_score > 0.5 ? '#ef4444' : 'var(--solid-green)'
                  }}>
                    {toneResult.tone_label}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Risk: {toneResult.escalation_risk}
                  </div>
                </div>

                <div className="card">
                  <span className="metric-label">Signals</span>
                  <ul style={{ listStyle: 'none', marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                    {toneResult.detected_signals.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Clean Rewrite */}
              <div className="card" style={{ border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '600', color: 'var(--solid-green)' }}>
                    Suggested Rewrite
                  </h4>

                  <button 
                    className="btn-secondary" 
                    onClick={handleCopyRewrite}
                    style={{ padding: '4px 8px', fontSize: '11px' }}
                  >
                    {copiedRewrite ? <Check size={12} color="var(--solid-green)" /> : <Copy size={12} />}
                    <span>{copiedRewrite ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <pre style={{
                  fontFamily: 'inherit',
                  whiteSpace: 'pre-wrap',
                  fontSize: '13px',
                  lineHeight: '1.5',
                  color: 'var(--text-primary)',
                  background: 'var(--bg-input)',
                  padding: '12px',
                  borderRadius: 'var(--radius-xs)'
                }}>
                  {toneResult.suggested_rewrite}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
