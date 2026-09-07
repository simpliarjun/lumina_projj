import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

export default function FinanceView() {
  const [financeData, setFinanceData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newClientName, setNewClientName] = useState('');
  const [newClientCompany, setNewClientCompany] = useState('');
  const [newClientRate, setNewClientRate] = useState('95');
  const [showAddClient, setShowAddClient] = useState(false);

  useEffect(() => {
    fetch('/api/finance/overview')
      .then(res => res.json())
      .then(data => {
        setFinanceData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const handleAddClient = async () => {
    if (!newClientName) return;
    try {
      await fetch('/api/finance/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newClientName,
          company: newClientCompany,
          hourly_rate: parseFloat(newClientRate),
          importance_score: 0.85,
          relationship_health_score: 0.9
        })
      });
      setNewClientName('');
      setNewClientCompany('');
      setShowAddClient(false);
      const res = await fetch('/api/finance/overview');
      const data = await res.json();
      setFinanceData(data);
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return <div className="view-content" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Loading...</div>;
  }

  const forecasts = financeData?.monthly_forecasts || [];
  const clients = financeData?.clients || [];
  const outstandingTotal = financeData?.total_outstanding_invoices || 4700;

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '780px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: '700', letterSpacing: '-0.02em' }}>
            Financial Stability
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Aligned with UN SDG 8.8 (Economic Stability for Solo Practitioners)
          </p>
        </div>

        <button 
          className="btn-primary" 
          onClick={() => setShowAddClient(!showAddClient)}
          style={{ padding: '6px 12px', fontSize: '12px' }}
        >
          <Plus size={14} />
          <span>Add Client</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="dashboard-grid" style={{ marginBottom: '20px' }}>
        <div className="card">
          <span className="metric-label">September Projection</span>
          <div className="metric-value" style={{ color: 'var(--solid-green)' }}>
            $11,500
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Target: $9,500 (121%)
          </div>
        </div>

        <div className="card">
          <span className="metric-label">Outstanding Invoices</span>
          <div className="metric-value" style={{ color: 'var(--solid-amber)' }}>
            ${outstandingTotal.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            2 client accounts
          </div>
        </div>

        <div className="card">
          <span className="metric-label">Q4 Pipeline Value</span>
          <div className="metric-value" style={{ color: 'var(--solid-blue)' }}>
            $26,000
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Retainer commitments
          </div>
        </div>
      </div>

      {/* Add Client Form */}
      {showAddClient && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '10px' }}>New Client</h4>
          <div className="form-row" style={{ marginBottom: '10px' }}>
            <input 
              type="text" 
              placeholder="Client Name" 
              value={newClientName} 
              onChange={e => setNewClientName(e.target.value)} 
            />
            <input 
              type="text" 
              placeholder="Company" 
              value={newClientCompany} 
              onChange={e => setNewClientCompany(e.target.value)} 
            />
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{ width: '130px' }}>
              <input 
                type="number" 
                placeholder="Rate ($/hr)" 
                value={newClientRate} 
                onChange={e => setNewClientRate(e.target.value)} 
                style={{ width: '100%' }}
              />
            </div>
            <button className="btn-primary" onClick={handleAddClient} style={{ padding: '6px 12px', fontSize: '12px' }}>Save</button>
            <button className="btn-secondary" onClick={() => setShowAddClient(false)} style={{ padding: '6px 12px', fontSize: '12px' }}>Cancel</button>
          </div>
        </div>
      )}

      {/* Monthly Forecast Table */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '10px' }}>
          Revenue Projection
        </h4>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
              <th style={{ padding: '6px' }}>Month</th>
              <th style={{ padding: '6px' }}>Projected</th>
              <th style={{ padding: '6px' }}>Target</th>
              <th style={{ padding: '6px' }}>Actual</th>
              <th style={{ padding: '6px' }}>Pending</th>
              <th style={{ padding: '6px' }}>Pipeline</th>
            </tr>
          </thead>
          <tbody>
            {forecasts.map(fc => (
              <tr key={fc.month} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '8px 6px', fontWeight: '500' }}>{fc.month}</td>
                <td style={{ padding: '8px 6px', color: 'var(--solid-green)' }}>${fc.projected_revenue.toLocaleString()}</td>
                <td style={{ padding: '8px 6px', color: 'var(--text-muted)' }}>${fc.target_revenue.toLocaleString()}</td>
                <td style={{ padding: '8px 6px' }}>${fc.actual_revenue.toLocaleString()}</td>
                <td style={{ padding: '8px 6px', color: fc.pending_invoices > 0 ? 'var(--solid-amber)' : 'var(--text-muted)' }}>
                  ${fc.pending_invoices.toLocaleString()}
                </td>
                <td style={{ padding: '8px 6px', color: 'var(--solid-blue)' }}>${fc.pipeline_deals.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Clients */}
      <div className="card">
        <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '10px' }}>
          Clients & Relationship Health
        </h4>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {clients.map(c => {
            const healthPct = Math.round((c.relationship_health_score || 0.85) * 100);
            return (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-xs)' }}>
                <div>
                  <div style={{ fontWeight: '500', fontSize: '13px' }}>{c.name}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.company || 'Direct'} • ${c.hourly_rate}/hr</div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Outstanding</div>
                    <div style={{ fontWeight: '600', fontSize: '12px', color: c.outstanding_invoices > 0 ? 'var(--solid-amber)' : 'var(--solid-green)' }}>
                      ${c.outstanding_invoices.toLocaleString()}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Health</div>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: healthPct > 80 ? 'var(--solid-green)' : 'var(--solid-amber)' }}>
                      {healthPct}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
