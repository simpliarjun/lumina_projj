import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import SkeletonLoader from '../components/SkeletonLoader';

export default function FinanceView({ isLoading }) {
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

  // Use both the parent App loading state and the component's own loading state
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

  if (loading || isLoading) {
    return (
      <div className="view-content" style={{ maxWidth: '780px', margin: '0 auto' }}>
        <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
          <div style={{ flex: 1 }}><SkeletonLoader type="card" count={1} /></div>
          <div style={{ flex: 1 }}><SkeletonLoader type="card" count={1} /></div>
          <div style={{ flex: 1 }}><SkeletonLoader type="card" count={1} /></div>
        </div>
        <SkeletonLoader type="card" count={1} />
        <SkeletonLoader type="card" count={1} />
      </div>
    );
  }

  const forecasts = financeData?.monthly_forecasts || [];
  const clients = financeData?.clients || [];
  // BUG-01 fix: use ?? 0 instead of || 4700 (magic fallback)
  const outstandingTotal = financeData?.total_outstanding_invoices ?? 0;

  // BUG-01 fix: derive current-month figures from the forecasts array
  const currentMonthKey = new Date().toISOString().slice(0, 7); // e.g. '2026-09'
  const currentForecast = forecasts.find(f => f.month === currentMonthKey) || null;
  const projectedRevenue = currentForecast?.projected_revenue ?? null;
  const targetRevenue = currentForecast?.target_revenue ?? null;
  const surplusPct = (projectedRevenue !== null && targetRevenue !== null && targetRevenue > 0)
    ? (((projectedRevenue - targetRevenue) / targetRevenue) * 100).toFixed(0)
    : null;

  // BUG-01 fix: compute average hourly rate from clients array
  const avgRate = clients.length > 0
    ? Math.round(clients.reduce((sum, c) => sum + (c.hourly_rate || 0), 0) / clients.length)
    : null;
  // BUG-01 fix: count clients with outstanding invoices
  const clientsDue = clients.filter(c => (c.outstanding_invoices || 0) > 0).length;

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '780px', margin: '0 auto' }}>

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

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 'var(--space-4)',
        marginBottom: 'var(--space-6)'
      }}>

        <div className="card">
          <div style={{ fontSize: 'var(--text-caption)', fontWeight: '500', color: 'var(--label-secondary)' }}>
            {new Date().toLocaleString('en-US', { month: 'long' })} Projected
          </div>
          <div style={{
            fontSize: 'var(--text-title-1)',
            fontWeight: '700',
            letterSpacing: '-0.025em',
            color: projectedRevenue !== null && targetRevenue !== null && projectedRevenue >= targetRevenue
              ? 'var(--apple-green)' : 'var(--apple-orange)',
            margin: 'var(--space-1) 0'
          }}>
            {projectedRevenue !== null ? `$${projectedRevenue.toLocaleString()}` : '--'}
          </div>
          <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--label-tertiary)' }}>
            {targetRevenue !== null
              ? `Target: $${targetRevenue.toLocaleString()}${surplusPct !== null ? ` (${surplusPct >= 0 ? '+' : ''}${surplusPct}%)` : ''}`
              : 'No forecast set for this month'}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 'var(--text-caption)', fontWeight: '500', color: 'var(--label-secondary)' }}>
            Outstanding Invoices
          </div>
          <div style={{
            fontSize: 'var(--text-title-1)',
            fontWeight: '700',
            letterSpacing: '-0.025em',
            color: outstandingTotal > 0 ? 'var(--apple-orange)' : 'var(--apple-green)',
            margin: 'var(--space-1) 0'
          }}>
            ${outstandingTotal.toLocaleString()}
          </div>
          <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--label-tertiary)' }}>
            {clientsDue > 0 ? `${clientsDue} client${clientsDue !== 1 ? 's' : ''} with open invoices` : 'All invoices cleared'}
          </div>
        </div>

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
            {clients.length} {clients.length === 1 ? 'Client' : 'Clients'}
          </div>
          <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--apple-blue)' }}>
            {avgRate !== null ? `Average Rate: $${avgRate}/hr` : 'No clients yet'}
          </div>
        </div>
      </div>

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
                <div style={{ fontSize: 'var(--text-micro)', color: 'var(--label-secondary)', marginBottom: 'var(--space-1)', fontVariantNumeric: 'tabular-nums' }}>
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
                  <span className="tag-chip tag-orange">
                    Due: ${c.outstanding_invoices.toLocaleString()}
                  </span>
                ) : (
                  <span className="tag-chip tag-green">
                    Paid in Full
                  </span>
                )}

                <span className="tag-chip tag-blue">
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
