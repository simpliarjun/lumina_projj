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
    return (
      <div className="view-content" style={{ color: 'var(--label-secondary)', fontSize: 'var(--text-subheadline)' }}>
        Loading Financial Overview...
      </div>
    );
  }

  const forecasts = financeData?.monthly_forecasts || [];
  const clients = financeData?.clients || [];
  const outstandingTotal = financeData?.total_outstanding_invoices || 4700;

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '780px', margin: '0 auto' }}>
      {/* View Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
        <div>
          <div style={{ fontSize: 'var(--text-footnote)', fontWeight: '500', color: 'var(--apple-blue)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Stability
          </div>
          <h2 style={{ fontSize: 'var(--text-title-1)', fontWeight: '700', letterSpacing: '-0.025em', color: 'var(--label-primary)', marginTop: '2px' }}>
            Financial & Client Health
          </h2>
        </div>

        <button 
          className="btn-primary" 
          onClick={() => setShowAddClient(!showAddClient)}
          style={{ gap: 'var(--space-2)' }}
        >
          <Plus size={15} strokeWidth={2.2} />
          <span>Add Client</span>
        </button>
      </div>

      {/* Apple Wallet Style Metric Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 'var(--space-4)',
        marginBottom: 'var(--space-6)'
      }}>
        {/* September Projection */}
        <div className="card">
          <div style={{ fontSize: 'var(--text-caption)', fontWeight: '500', color: 'var(--label-secondary)' }}>
            September Projected
          </div>
          <div style={{ 
            fontSize: 'var(--text-title-1)', 
            fontWeight: '700', 
            letterSpacing: '-0.025em', 
            color: 'var(--apple-green)',
            margin: 'var(--space-1) 0'
          }}>
            $11,500
          </div>
          <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--label-tertiary)' }}>
            Target: $9,500 (+21% surplus)
          </div>
        </div>

        {/* Outstanding Invoices */}
        <div className="card">
          <div style={{ fontSize: 'var(--text-caption)', fontWeight: '500', color: 'var(--label-secondary)' }}>
            Outstanding Invoices
          </div>
          <div style={{ 
            fontSize: 'var(--text-title-1)', 
            fontWeight: '700', 
            letterSpacing: '-0.025em', 
            color: 'var(--apple-orange)',
            margin: 'var(--space-1) 0'
          }}>
            ${outstandingTotal.toLocaleString()}
          </div>
          <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--label-tertiary)' }}>
            2 client accounts due
          </div>
        </div>

        {/* Pipeline Value */}
        <div className="card">
          <div style={{ fontSize: 'var(--text-caption)', fontWeight: '500', color: 'var(--label-secondary)' }}>
            Active Retainers
          </div>
          <div style={{ 
            fontSize: 'var(--text-title-1)', 
            fontWeight: '700', 
            letterSpacing: '-0.025em', 
            color: 'var(--label-primary)',
            margin: 'var(--space-1) 0'
          }}>
            3 Clients
          </div>
          <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--apple-blue)' }}>
            Average Rate: $95/hr
          </div>
        </div>
      </div>

      {/* Add Client Inline Form */}
      {showAddClient && (
        <div className="card" style={{ marginBottom: 'var(--space-6)', backgroundColor: 'var(--system-fill)' }}>
          <div className="card-title" style={{ marginBottom: 'var(--space-3)' }}>Add Client Account</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
            <input 
              type="text" 
              placeholder="Contact Name" 
              value={newClientName} 
              onChange={(e) => setNewClientName(e.target.value)} 
            />
            <input 
              type="text" 
              placeholder="Company" 
              value={newClientCompany} 
              onChange={(e) => setNewClientCompany(e.target.value)} 
            />
            <input 
              type="number" 
              placeholder="Hourly Rate ($)" 
              value={newClientRate} 
              onChange={(e) => setNewClientRate(e.target.value)} 
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <button className="btn-secondary" onClick={() => setShowAddClient(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleAddClient}>Save Client</button>
          </div>
        </div>
      )}

      {/* 6-Month Cashflow Trajectory (Apple Health / Numbers Style Bar Chart) */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <div>
            <span className="card-title">Rolling Revenue Trajectory</span>
            <p className="card-subtitle">Q3–Q4 Forecasted cashflow vs sovereign baseline</p>
          </div>
          <span style={{ fontSize: 'var(--text-caption)', color: 'var(--apple-blue)', fontWeight: '600' }}>
            USD ($)
          </span>
        </div>

        <div style={{ 
          display: 'flex', 
          alignItems: 'flex-end', 
          gap: 'var(--space-4)', 
          height: '140px', 
          padding: 'var(--space-4) 0 var(--space-2) 0',
          borderBottom: '1px solid var(--separator)'
        }}>
          {forecasts.map((fc) => {
            const heightPct = Math.round((fc.projected_revenue / 15000) * 100);
            const isCurrent = fc.month === '2026-09';
            return (
              <div key={fc.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                <div style={{ fontSize: '10px', color: 'var(--label-secondary)', marginBottom: '4px', fontVariantNumeric: 'tabular-nums' }}>
                  ${(fc.projected_revenue / 1000).toFixed(1)}k
                </div>
                <div style={{
                  width: '100%',
                  maxWidth: '36px',
                  height: `${heightPct}%`,
                  backgroundColor: isCurrent ? 'var(--apple-blue)' : 'var(--system-fill-secondary)',
                  borderRadius: '4px 4px 0 0',
                  transition: 'height var(--transition-base)'
                }} />
                <span style={{ 
                  fontSize: 'var(--text-caption-2)', 
                  color: isCurrent ? 'var(--label-primary)' : 'var(--label-tertiary)', 
                  fontWeight: isCurrent ? '700' : '500',
                  marginTop: '6px' 
                }}>
                  {fc.month.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Client Accounts Table */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Active Client Relationships</span>
          <span style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
            {clients.length} Accounts
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {clients.map((c) => (
            <div key={c.id} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 'var(--space-3) var(--space-4)',
              backgroundColor: 'var(--system-fill)',
              borderRadius: 'var(--radius-control)'
            }}>
              <div>
                <div style={{ fontSize: 'var(--text-subheadline)', fontWeight: '600', color: 'var(--label-primary)' }}>
                  {c.name}
                </div>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
                  {c.company} • ${c.hourly_rate}/hr
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                {c.outstanding_invoices > 0 ? (
                  <span style={{
                    fontSize: 'var(--text-caption)',
                    color: 'var(--apple-orange)',
                    backgroundColor: 'var(--apple-orange-subtle)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: '600'
                  }}>
                    Due: ${c.outstanding_invoices.toLocaleString()}
                  </span>
                ) : (
                  <span style={{
                    fontSize: 'var(--text-caption)',
                    color: 'var(--apple-green)',
                    backgroundColor: 'var(--apple-green-subtle)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-xs)',
                    fontWeight: '600'
                  }}>
                    Paid in Full
                  </span>
                )}
                
                <span style={{
                  fontSize: 'var(--text-caption)',
                  color: 'var(--apple-blue)',
                  backgroundColor: 'var(--apple-blue-subtle)',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-xs)',
                  fontWeight: '600'
                }}>
                  Health: {Math.round(c.relationship_health_score * 100)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
