import React, { useState, useEffect } from 'react';
import { 
  Search, 
  AlertTriangle, 
  FileText, 
  Copy, 
  Check, 
  Lock,
  Plus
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

  const handleInjectSocraticTasks = async () => {
    if (!socraticAnalysis?.decomposed_tasks) return;
    try {
      await fetch('/api/socratic/inject-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: socraticAnalysis.decomposed_tasks,
          target: 'timeline',
          start_date: '2026-09-04'
        })
      });
      setInjectedSuccess(true);
      if (onInjectTasks) onInjectTasks();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRunTone = async () => {
    if (!draftMessage.trim()) return;
    setToneLoading(true);
    try {
      const res = await fetch('/api/tone/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draft_message: draftMessage, client_name: "Client Partner" })
      });
      const data = await res.json();
      setToneResult(data);
    } catch (e) {
      console.error(e);
    } finally {
      setToneLoading(false);
    }
  };

  const handleCopyRewrite = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedRewrite(true);
    setTimeout(() => setCopiedRewrite(false), 2000);
  };

  const riskScore = burnoutData?.risk_score !== undefined ? Math.round(burnoutData.risk_score * 100) : 14;
  const warningLevel = burnoutData?.warning_level || 'normal';

  // Normalize 14-day trajectory items to numbers (0-100)
  const trajectoryPoints = Array.isArray(burnoutData?.["14_day_trajectory"])
    ? burnoutData["14_day_trajectory"].map(item => {
        if (typeof item === 'number') return Math.round(item);
        if (item && typeof item.score === 'number') return Math.round(item.score * 100);
        return 14;
      })
    : [12, 14, 15, 14, 13, 16, 15, 17, 18, 16, 15, 14, 15, riskScore];

  // Normalize attributions: backend returns a dictionary { key: { label, percentage, ... } }
  const attributionList = (() => {
    if (!burnoutData?.attributions) {
      return [
        { dimension: "Active Session Length", relative_importance_pct: 32.5 },
        { dimension: "Post-22:00 Screen Time", relative_importance_pct: 24.1 },
        { dimension: "Context Switching Frequency", relative_importance_pct: 18.4 },
        { dimension: "Consecutive High Load Days", relative_importance_pct: 15.0 },
        { dimension: "Keystroke Jitter Percentile", relative_importance_pct: 10.0 }
      ];
    }
    if (Array.isArray(burnoutData.attributions)) {
      return burnoutData.attributions.map(attr => ({
        dimension: attr.dimension || attr.label || 'Metric',
        relative_importance_pct: typeof attr.relative_importance_pct === 'number' 
          ? attr.relative_importance_pct 
          : (typeof attr.percentage === 'number' ? attr.percentage : 15)
      }));
    }
    return Object.entries(burnoutData.attributions).map(([key, val]) => ({
      dimension: val.label || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      relative_importance_pct: typeof val.percentage === 'number' ? Math.round(val.percentage * 10) / 10 : 15
    }));
  })();

  return (
    <div className="view-content animate-fade-in">
      {/* Header */}
      <div style={{ marginBottom: 'var(--space-5)' }}>
        <div style={{ fontSize: 'var(--text-footnote)', fontWeight: '500', color: 'var(--apple-blue)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Intelligence
        </div>
        <h2 style={{ fontSize: 'var(--text-title-1)', fontWeight: '700', letterSpacing: '-0.025em', color: 'var(--label-primary)', marginTop: '2px' }}>
          Air-Gapped Sovereign AI
        </h2>
      </div>

      {/* Apple UISegmentedControl Tab Bar */}
      <div className="segmented-control" style={{ marginBottom: 'var(--space-6)' }}>
        <button
          className={`segmented-option ${subTab === 'burnout' ? 'active' : ''}`}
          onClick={() => setSubTab('burnout')}
        >
          Fatigue Diagnostics
        </button>
        <button
          className={`segmented-option ${subTab === 'dprag' ? 'active' : ''}`}
          onClick={() => setSubTab('dprag')}
        >
          Differential Privacy RAG
        </button>
        <button
          className={`segmented-option ${subTab === 'socratic' ? 'active' : ''}`}
          onClick={() => setSubTab('socratic')}
        >
          Project Scoping
        </button>
        <button
          className={`segmented-option ${subTab === 'tone' ? 'active' : ''}`}
          onClick={() => setSubTab('tone')}
        >
          Tone Guard
        </button>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* TAB 1: CONTINUOUS BURNOUT ENGINE (Apple Health Aesthetic)        */}
      {/* ---------------------------------------------------------------- */}
      {subTab === 'burnout' && (
        <div>
          {/* Main Metric Hero Card */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
              <div>
                <span className="form-label" style={{ marginBottom: '4px' }}>14-Day Bi-LSTM Prediction</span>
                <div style={{ 
                  fontSize: 'var(--text-hero)', 
                  fontWeight: '700', 
                  letterSpacing: '-0.03em', 
                  color: warningLevel === 'alert' ? 'var(--apple-red)' : warningLevel === 'warning' ? 'var(--apple-orange)' : 'var(--apple-blue)' 
                }}>
                  {riskScore}%
                </div>
                <div style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-secondary)', marginTop: '2px' }}>
                  Current Status: <strong style={{ color: 'var(--label-primary)', textTransform: 'capitalize' }}>{warningLevel}</strong>
                </div>
              </div>

              <button 
                className="btn-secondary" 
                onClick={onRefreshBurnout} 
                style={{ fontSize: 'var(--text-caption)' }}
              >
                Refresh Inference
              </button>
            </div>

            {/* 14-Day Trajectory Spark Bar (Apple Health Style) */}
            <div style={{ marginTop: 'var(--space-4)' }}>
              <div style={{ fontSize: 'var(--text-caption)', fontWeight: '600', color: 'var(--label-secondary)', marginBottom: 'var(--space-2)' }}>
                Rolling 14-Day Risk Trajectory
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '60px', padding: '4px 0' }}>
                {trajectoryPoints.map((val, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                    <div style={{
                      width: '100%',
                      height: `${Math.max(10, Math.min(100, val))}%`,
                      backgroundColor: i === trajectoryPoints.length - 1 ? 'var(--apple-blue)' : 'var(--system-fill-secondary)',
                      borderRadius: 'var(--space-1)'
                    }} />
                    <span style={{ fontSize: 'var(--text-micro)', color: 'var(--label-tertiary)', marginTop: '4px' }}>D{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* KernelSHAP Attribution Dimension Bars */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="card-header">
              <span className="card-title">Telemetry Attribution Breakdown</span>
              <span style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>KernelSHAP</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {attributionList.map((attr, idx) => (
                <div key={idx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-subheadline)', marginBottom: 'var(--space-1)' }}>
                    <span style={{ fontWeight: '500', color: 'var(--label-primary)' }}>{attr.dimension}</span>
                    <span style={{ color: 'var(--label-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                      {attr.relative_importance_pct}%
                    </span>
                  </div>
                  <div style={{ height: '6px', backgroundColor: 'var(--system-fill)', borderRadius: 'var(--space-1)', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${Math.max(0, Math.min(100, attr.relative_importance_pct))}%`,
                      backgroundColor: idx === 0 ? 'var(--apple-blue)' : idx === 1 ? 'var(--apple-orange)' : 'var(--apple-teal)',
                      borderRadius: 'var(--space-1)'
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Natural Language Diagnostic Card */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Sovereign Assessment</span>
              <span style={{ fontSize: 'var(--text-caption)', color: 'var(--apple-blue)', fontWeight: '600' }}>Air-Gapped</span>
            </div>
            <p style={{ fontSize: 'var(--text-callout)', color: 'var(--label-secondary)', lineHeight: '1.5' }}>
              {burnoutData?.natural_language_explanation || "Continuous monitoring indicates stable cognitive equilibrium. Work patterns align with healthy independent practice boundaries."}
            </p>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 2: DIFFERENTIALLY PRIVATE RAG (Apple Privacy Console)        */}
      {/* ---------------------------------------------------------------- */}
      {subTab === 'dprag' && (
        <div>
          {/* Privacy Level Control Card */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
              <div>
                <span className="card-title">Privacy Budget Parameter (&epsilon;)</span>
                <p className="card-subtitle">Grislain's Exponential Noise Mechanism for Non-Disclosure Protection</p>
              </div>
              <span style={{ 
                fontSize: 'var(--text-headline)', 
                fontWeight: '700', 
                color: 'var(--apple-blue)',
                fontVariantNumeric: 'tabular-nums'
              }}>
                &epsilon; = {epsilon}
              </span>
            </div>

            <input 
              type="range"
              min="0.5"
              max="3.0"
              step="0.1"
              value={epsilon}
              onChange={(e) => setEpsilon(e.target.value)}
              style={{ width: '100%', accentColor: 'var(--apple-blue)', margin: 'var(--space-3) 0' }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-caption)', color: 'var(--label-tertiary)' }}>
              <span>0.5 (Maximum Mathematical Perturbation)</span>
              <span>1.0 (Recommended Balance)</span>
              <span>3.0 (Low Perturbation)</span>
            </div>
          </div>

          {/* Sovereign Retrieval Query Box */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <span className="form-label">Private Knowledge Query</span>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <input 
                type="text"
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                placeholder="Ask about client contracts, NDAs, or technical specs..."
                style={{ flex: 1 }}
              />
              <button 
                className="btn-primary"
                onClick={handleRunRAG}
                disabled={ragLoading}
                style={{ gap: 'var(--space-2)' }}
              >
                <Search size={15} strokeWidth={2.2} />
                <span>{ragLoading ? 'Searching...' : 'Retrieve'}</span>
              </button>
            </div>

            {/* Synthesized Output */}
            {ragResults && (
              <div style={{ 
                marginTop: 'var(--space-4)', 
                padding: 'var(--space-4)', 
                backgroundColor: 'var(--system-fill)', 
                borderRadius: 'var(--radius-control)',
                border: '1px solid var(--separator)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                  <Lock size={14} color="var(--apple-green)" strokeWidth={2} />
                  <span style={{ fontSize: 'var(--text-footnote)', fontWeight: '600', color: 'var(--label-primary)' }}>
                    Local Private Synthesis
                  </span>
                  <span style={{ fontSize: 'var(--text-caption)', color: 'var(--apple-green)', fontWeight: '500' }}>
                    0 Cloud Bytes Transmitted
                  </span>
                </div>
                <p style={{ fontSize: 'var(--text-callout)', color: 'var(--label-secondary)', lineHeight: '1.5' }}>
                  {ragResults.synthesized_answer}
                </p>
              </div>
            )}
          </div>

          {/* Local Documents Repository */}
          <div className="card">
            <div className="card-header">
              <div>
                <span className="card-title">Encrypted Document Store</span>
                <p className="card-subtitle">Stored on-device in local SQLite repository</p>
              </div>
              <button 
                className="btn-secondary" 
                onClick={() => setShowAddDoc(!showAddDoc)}
                style={{ fontSize: 'var(--text-caption)' }}
              >
                <Plus size={13} />
                <span>Add NDA Doc</span>
              </button>
            </div>

            {showAddDoc && (
              <div style={{ 
                marginBottom: 'var(--space-4)', 
                padding: 'var(--space-4)', 
                backgroundColor: 'var(--system-fill)', 
                borderRadius: 'var(--radius-control)' 
              }}>
                <input 
                  type="text" 
                  placeholder="Document Title (e.g., Client Master Services Agreement)" 
                  value={newDocTitle} 
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  style={{ width: '100%', marginBottom: 'var(--space-2)' }}
                />
                <textarea 
                  rows={3} 
                  placeholder="Paste confidential agreement or spec content here..." 
                  value={newDocContent} 
                  onChange={(e) => setNewDocContent(e.target.value)}
                  style={{ width: '100%', marginBottom: 'var(--space-3)' }}
                />
                <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end' }}>
                  <button className="btn-secondary" onClick={() => setShowAddDoc(false)}>Cancel</button>
                  <button className="btn-primary" onClick={handleCreateDocument}>Encrypt & Ingest</button>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {documents.map((doc) => (
                <div key={doc.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-3) var(--space-4)',
                  backgroundColor: 'var(--system-fill)',
                  borderRadius: 'var(--radius-control)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <FileText size={16} color="var(--apple-blue)" strokeWidth={1.8} />
                    <div>
                      <div style={{ fontSize: 'var(--text-subheadline)', fontWeight: '600', color: 'var(--label-primary)' }}>
                        {doc.title}
                      </div>
                      <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
                        {doc.client_name} • Local Index Active
                      </div>
                    </div>
                  </div>
                  <span className={doc.is_nda ? 'tag-chip tag-orange' : 'tag-chip'}>
                    {doc.is_nda ? 'NDA Restricted' : 'Standard'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 3: SOCRATIC PROJECT SCOPING AGENT                            */}
      {/* ---------------------------------------------------------------- */}
      {subTab === 'socratic' && (
        <div>
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <span className="card-title">Client Brief Decomposition</span>
            <p className="card-subtitle">ALIGNAgent-inspired 3-stage scoping agent identifying specification gaps</p>

            <textarea 
              rows={3}
              value={projectBrief}
              onChange={(e) => setProjectBrief(e.target.value)}
              placeholder="Paste raw, unstructured client request or proposal..."
              style={{ width: '100%', marginTop: 'var(--space-3)', marginBottom: 'var(--space-3)' }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                className="btn-primary"
                onClick={handleRunSocratic}
                disabled={socraticLoading}
              >
                {socraticLoading ? 'Analyzing Scope...' : 'Decompose Brief'}
              </button>
            </div>
          </div>

          {socraticAnalysis && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {/* Identified Gaps */}
              <div className="card">
                <span className="card-title">Identified Ambiguity & Scope Creep Risks</span>
                <div style={{ marginTop: 'var(--space-3)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  {socraticAnalysis.identified_gaps?.map((gap, i) => (
                    <div key={i} style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 'var(--space-2)',
                      fontSize: 'var(--text-subheadline)',
                      color: 'var(--label-secondary)'
                    }}>
                      <AlertTriangle size={15} color="var(--apple-orange)" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{gap}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Decomposed Tasks */}
              <div className="card">
                <div className="card-header">
                  <div>
                    <span className="card-title">Decomposed Deliverables</span>
                    <p className="card-subtitle">Synthesized schedule-ready milestones</p>
                  </div>
                  <button 
                    className="btn-primary" 
                    onClick={handleInjectSocraticTasks}
                    disabled={injectedSuccess}
                  >
                    {injectedSuccess ? 'Injected to Schedule ✓' : 'Inject All into Schedule'}
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  {socraticAnalysis.decomposed_tasks?.map((t, idx) => (
                    <div key={idx} style={{
                      padding: 'var(--space-3) var(--space-4)',
                      backgroundColor: 'var(--system-fill)',
                      borderRadius: 'var(--radius-control)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <div style={{ fontSize: 'var(--text-subheadline)', fontWeight: '600', color: 'var(--label-primary)' }}>
                          {t.title}
                        </div>
                        <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
                          Est: {t.estimated_hours}h • Energy: {t.energy_points} EP
                        </div>
                      </div>
                      <span style={{ fontSize: 'var(--text-caption)', color: 'var(--apple-blue)', fontWeight: '600' }}>
                        Ready
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* TAB 4: EMOTIONAL TONE GUARD                                      */}
      {/* ---------------------------------------------------------------- */}
      {subTab === 'tone' && (
        <div>
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <span className="card-title">Professional Boundary Preservation</span>
            <p className="card-subtitle">Detects tension signals and drafts constructive, relationship-protecting rewrites</p>

            <textarea 
              rows={3}
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              placeholder="Paste email or Slack draft before sending..."
              style={{ width: '100%', marginTop: 'var(--space-3)', marginBottom: 'var(--space-3)' }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                className="btn-primary"
                onClick={handleRunTone}
                disabled={toneLoading}
              >
                {toneLoading ? 'Analyzing...' : 'Analyze Communication'}
              </button>
            </div>
          </div>

          {toneResult && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                <span className="card-title">Recommended Constructive Rewrite</span>
                <span className={toneResult.friction_risk_score > 0.4 ? 'tag-chip tag-orange' : 'tag-chip tag-green'}>
                  Friction Index: {Math.round(toneResult.friction_risk_score * 100)}%
                </span>
              </div>

              <div style={{
                padding: 'var(--space-4)',
                backgroundColor: 'var(--system-fill)',
                borderRadius: 'var(--radius-control)',
                fontSize: 'var(--text-callout)',
                color: 'var(--label-primary)',
                lineHeight: '1.5',
                marginBottom: 'var(--space-4)'
              }}>
                {toneResult.suggested_rewrite}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button 
                  className="btn-secondary"
                  onClick={() => handleCopyRewrite(toneResult.suggested_rewrite)}
                  style={{ gap: 'var(--space-2)' }}
                >
                  {copiedRewrite ? <Check size={14} color="var(--apple-green)" /> : <Copy size={14} />}
                  <span>{copiedRewrite ? 'Copied to Clipboard' : 'Copy Rewrite'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
