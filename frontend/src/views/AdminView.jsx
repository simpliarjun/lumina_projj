import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, Shield, Activity, Clock, AlertTriangle, CheckCircle,
  UserX, UserCheck, Crown, Trash2, RefreshCw, ChevronDown, ChevronUp,
  Server, Lock, Database
} from 'lucide-react';

export default function AdminView() {
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [systemHealth, setSystemHealth] = useState(null);
  const [activeTab, setActiveTab] = useState('users');
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [adminStatus, setAdminStatus] = useState('');
  const [auditPage, setAuditPage] = useState(0);
  const [expandedLog, setExpandedLog] = useState(null);
  const [loading, setLoading] = useState(true);

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceLoading, setMaintenanceLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/users', { credentials: 'include' });
      if (res.ok) setUsers(await res.json());
    } catch { /* */ }
  }, []);

  const fetchAuditLogs = useCallback(async (offset = 0) => {
    try {
      const res = await fetch(`/api/admin/audit-logs?limit=50&offset=${offset}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.logs);
        setAuditTotal(data.total);
      }
    } catch { /* */ }
  }, []);

  const fetchSystemHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/system-health', { credentials: 'include' });
      if (res.ok) setSystemHealth(await res.json());
    } catch { /* */ }
  }, []);

  const fetchMaintenance = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/maintenance', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMaintenanceMode(Boolean(data.maintenance_mode));
      }
    } catch { /* */ }
  }, []);

  useEffect(() => {
    Promise.all([fetchUsers(), fetchAuditLogs(), fetchSystemHealth(), fetchMaintenance()])
      .finally(() => setLoading(false));
  }, [fetchUsers, fetchAuditLogs, fetchSystemHealth, fetchMaintenance]);

  const toggleMaintenance = async () => {
    setMaintenanceLoading(true);
    try {
      const res = await fetch('/api/admin/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ enabled: !maintenanceMode }),
      });
      if (res.ok) {
        const data = await res.json();
        setMaintenanceMode(Boolean(data.maintenance_mode));
      }
    } catch { /* */ }
    finally {
      setMaintenanceLoading(false);
    }
  };

  const toggleActive = async (userId) => {
    const res = await fetch(`/api/admin/users/${userId}/toggle-active`, {
      method: 'POST', credentials: 'include'
    });
    if (res.ok) fetchUsers();
  };

  const changeRole = async (userId, newRole) => {
    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole }),
    });
    if (res.ok) fetchUsers();
  };

  const terminateAllSessions = async () => {
    setAdminStatus('');
    const res = await fetch('/api/admin/sessions', { method: 'DELETE', credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      setConfirmRevoke(false);
      setAdminStatus(`Revoked ${data.revoked_sessions} active sessions.`);
      fetchSystemHealth();
    } else {
      setAdminStatus('Failed to revoke active sessions.');
    }
  };

  const getActionColor = (action) => {
    const colors = {
      login: 'var(--apple-green)', register: 'var(--apple-blue)',
      failed_login: 'var(--apple-red)', logout: 'var(--label-secondary)',
      token_refresh: 'var(--apple-teal)', token_reuse_detected: 'var(--apple-red)',
      user_activated: 'var(--apple-green)', user_deactivated: 'var(--apple-orange)',
      role_change: 'var(--apple-purple)', gdpr_shred: 'var(--apple-red)',
      mass_session_revocation: 'var(--apple-orange)',
    };
    return colors[action] || 'var(--label-secondary)';
  };

  if (loading) {
    return (
      <div className="view-content">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
    );
  }

  return (
    <div className="view-content">
      <div className="timeline-header-wrap">
        <div>
          <div className="timeline-header-subtitle">COMMAND CENTER</div>
          <h1 className="timeline-header-title">Admin Panel</h1>
        </div>
      </div>

      {/* KPI Cards */}
      {systemHealth && (
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <div className="admin-kpi-icon" style={{ backgroundColor: 'var(--apple-blue-subtle)', color: 'var(--apple-blue)' }}>
              <Users size={20} />
            </div>
            <div className="admin-kpi-data">
              <span className="admin-kpi-value">{systemHealth.users?.total || 0}</span>
              <span className="admin-kpi-label">Total Users</span>
            </div>
          </div>
          <div className="admin-kpi-card">
            <div className="admin-kpi-icon" style={{ backgroundColor: 'var(--apple-green-subtle)', color: 'var(--apple-green)' }}>
              <Activity size={20} />
            </div>
            <div className="admin-kpi-data">
              <span className="admin-kpi-value">{systemHealth.active_sessions || 0}</span>
              <span className="admin-kpi-label">Active Sessions</span>
            </div>
          </div>
          <div className="admin-kpi-card">
            <div className="admin-kpi-icon" style={{ backgroundColor: 'var(--apple-orange-subtle)', color: 'var(--apple-orange)' }}>
              <Shield size={20} />
            </div>
            <div className="admin-kpi-data">
              <span className="admin-kpi-value">{systemHealth.audit_log_entries || 0}</span>
              <span className="admin-kpi-label">Audit Events</span>
            </div>
          </div>
          <div className="admin-kpi-card">
            <div className="admin-kpi-icon" style={{ backgroundColor: 'var(--apple-purple-subtle)', color: 'var(--apple-purple)' }}>
              <Server size={20} />
            </div>
            <div className="admin-kpi-data">
              <span className="admin-kpi-value">{systemHealth.waf?.active_rate_keys || 0}</span>
              <span className="admin-kpi-label">WAF Tracked IPs</span>
            </div>
          </div>
        </div>
      )}

      {/* Segmented Control */}
      <div className="segmented-control" style={{ marginBottom: 'var(--space-6)' }}>
        {['users', 'audit', 'system'].map(tab => (
          <button
            key={tab}
            className={`segmented-option ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'users' && <Users size={14} />}
            {tab === 'audit' && <Clock size={14} />}
            {tab === 'system' && <Server size={14} />}
            <span style={{ marginLeft: 4 }}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
          </button>
        ))}
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="inset-group animate-fade-in">
          {users.map(u => (
            <div key={u.id} className="inset-row admin-user-row">
              <div className="admin-user-info">
                <div className="admin-avatar">{(u.display_name || u.email)[0].toUpperCase()}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-callout)' }}>
                    {u.display_name || u.full_name || u.email}
                  </div>
                  <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>{u.email}</div>
                </div>
              </div>
              <div className="admin-user-actions">
                <span className={`tag-chip ${u.role === 'admin' ? 'tag-blue' : ''}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  {u.role === 'admin' && <Crown size={10} />}
                  {u.role}
                </span>
                <span className={`tag-chip ${u.is_active ? 'tag-green' : 'tag-red'}`}>
                  {u.is_active ? 'Active' : 'Disabled'}
                </span>
                <button
                  className="btn-triage"
                  onClick={() => toggleActive(u.id)}
                  title={u.is_active ? 'Deactivate' : 'Activate'}
                >
                  {u.is_active ? <UserX size={13} /> : <UserCheck size={13} />}
                </button>
                <button
                  className="btn-triage"
                  onClick={() => changeRole(u.id, u.role === 'admin' ? 'user' : 'admin')}
                  title={`Make ${u.role === 'admin' ? 'user' : 'admin'}`}
                >
                  <Crown size={13} />
                </button>
              </div>
            </div>
          ))}
          {users.length === 0 && (
            <div className="inset-row" style={{ justifyContent: 'center', color: 'var(--label-secondary)' }}>
              No users registered yet.
            </div>
          )}
        </div>
      )}

      {/* Audit Tab */}
      {activeTab === 'audit' && (
        <div className="animate-fade-in">
          <div className="inset-group">
            {auditLogs.map(log => (
              <button
                key={log.id}
                type="button"
                className="inset-row admin-audit-row"
                onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                aria-expanded={expandedLog === log.id}
                style={{ cursor: 'pointer', flexDirection: 'column', alignItems: 'stretch', width: '100%', textAlign: 'left', border: 'none', background: 'transparent' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <span
                      className="admin-audit-dot"
                      style={{ backgroundColor: getActionColor(log.action) }}
                    />
                    <div>
                      <span style={{ fontWeight: 600, fontSize: 'var(--text-subheadline)' }}>{log.action}</span>
                      <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-tertiary)', marginTop: 1 }}>
                        {new Date(log.timestamp).toLocaleString()} | {log.ip_address || 'system'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    {log.user_id && <span className="tag-chip" style={{ fontSize: 'var(--text-micro)' }}>UID:{log.user_id}</span>}
                    {expandedLog === log.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </div>
                </div>
                {expandedLog === log.id && log.details && (
                  <pre className="admin-audit-detail animate-fade-in">
                    {typeof log.details === 'string' ? log.details : JSON.stringify(log.details, null, 2)}
                  </pre>
                )}
              </button>
            ))}
            {auditLogs.length === 0 && (
              <div className="inset-row" style={{ justifyContent: 'center', color: 'var(--label-secondary)' }}>
                No audit events recorded.
              </div>
            )}
          </div>
          {auditTotal > 50 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={auditPage === 0}
                onClick={() => { setAuditPage(p => p - 1); fetchAuditLogs((auditPage - 1) * 50); }}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={(auditPage + 1) * 50 >= auditTotal}
                onClick={() => { setAuditPage(p => p + 1); fetchAuditLogs((auditPage + 1) * 50); }}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* System Tab */}
      {activeTab === 'system' && systemHealth && (
        <div className="animate-fade-in">
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="card-header">
              <div>
                <div className="card-title">System Controls</div>
                <div className="card-subtitle">Security management actions</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
              {confirmRevoke ? (
                <>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={terminateAllSessions}
                    style={{ backgroundColor: 'var(--apple-red)' }}
                  >
                    Confirm Revoke All Sessions
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setConfirmRevoke(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setConfirmRevoke(true)}
                  style={{ backgroundColor: 'var(--apple-red)' }}
                >
                  <Trash2 size={14} /> Terminate All Sessions
                </button>
              )}
              <button type="button" className="btn-secondary" onClick={() => { fetchUsers(); fetchAuditLogs(); fetchSystemHealth(); fetchMaintenance(); }}>
                <RefreshCw size={14} /> Refresh Data
              </button>
            </div>
            {adminStatus && (
              <div role="status" style={{ marginTop: 12, fontSize: 13, color: '#7FE09E' }}>
                {adminStatus}
              </div>
            )}
          </div>

          {/* Maintenance Mode Gatekeeper */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="card-header">
              <div>
                <div className="card-title">Maintenance Mode Gatekeeper</div>
                <div className="card-subtitle">
                  Restricts API access to administrators only; non-admin clients receive HTTP 503
                </div>
              </div>
              <span className={`status-pill ${maintenanceMode ? 'locked' : 'active'}`}>
                {maintenanceMode ? 'Maintenance Active' : 'System Operational'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'var(--space-3)', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
              <p style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-secondary)', margin: 0, flex: 1, minWidth: 260 }}>
                {maintenanceMode
                  ? 'Active: All non-admin endpoints and regular user traffic are blocked by the on-device WAF.'
                  : 'Inactive: Normal operation. All authorized users have full sovereign access.'}
              </p>
              <button
                className={maintenanceMode ? 'btn-primary' : 'destructive-btn'}
                onClick={toggleMaintenance}
                disabled={maintenanceLoading}
                style={{ minWidth: 170, padding: '9px 16px', borderRadius: 'var(--radius-control)' }}
              >
                {maintenanceLoading ? (
                  <RefreshCw size={14} className="spin-animation" />
                ) : maintenanceMode ? (
                  'Disable Maintenance'
                ) : (
                  'Enable Maintenance'
                )}
              </button>
            </div>
          </div>

          {/* Integrity Coverage */}
          <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
            <div className="card-header">
              <div>
                <div className="card-title">Integrity Coverage</div>
                <div className="card-subtitle">HMAC-SHA256 verification status per table</div>
              </div>
              <Lock size={18} style={{ color: 'var(--apple-green)' }} />
            </div>
            <div className="inset-group" style={{ margin: 0, boxShadow: 'none' }}>
              {systemHealth.integrity_coverage && Object.entries(systemHealth.integrity_coverage).map(([table, stats]) => (
                <div key={table} className="inset-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <Database size={14} style={{ color: 'var(--label-tertiary)' }} />
                    <span style={{ fontWeight: 600 }}>{table}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <span className="tag-chip">{stats.hashed}/{stats.total} rows</span>
                    {stats.hashed === stats.total && stats.total > 0 ? (
                      <CheckCircle size={16} style={{ color: 'var(--apple-green)' }} />
                    ) : (
                      <AlertTriangle size={16} style={{ color: 'var(--apple-orange)' }} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* WAF Config */}
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">WAF Configuration</div>
                <div className="card-subtitle">Web Application Firewall status</div>
              </div>
              <Shield size={18} style={{ color: 'var(--apple-blue)' }} />
            </div>
            <div className="inset-group" style={{ margin: 0, boxShadow: 'none' }}>
              <div className="inset-row">
                <span>Auth Rate Limit</span>
                <span className="tag-chip tag-blue">{systemHealth.waf?.auth_rate_limit || 0} req/min</span>
              </div>
              <div className="inset-row">
                <span>General Rate Limit</span>
                <span className="tag-chip tag-blue">{systemHealth.waf?.general_rate_limit || 0} req/min</span>
              </div>
              <div className="inset-row">
                <span>Max Body Size</span>
                <span className="tag-chip">{systemHealth.waf?.max_body_size_mb || 0} MB</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
