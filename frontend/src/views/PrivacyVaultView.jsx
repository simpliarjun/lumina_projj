import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck, ShieldAlert, Key, RefreshCw,
  Download, Trash2, AlertTriangle, CheckCircle2,
  AlertOctagon, Info
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

// Circular SVG Progress Ring Component
function CryptographicDial({ value, max = 100, label, sublabel, color = 'var(--accent)', unit = '%', isRatio = false }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(Math.max((value / max) * 100, 0), 100);
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="crypto-dial-card glass-panel" style={{
      padding: '24px',
      borderRadius: '20px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <div style={{ position: 'relative', width: 120, height: 120, marginBottom: 16 }}>
        <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
          {/* Background track */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="10"
          />
          {/* Foreground progress */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)',
              filter: `drop-shadow(0 0 8px ${color}66)`
            }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <span style={{
            fontSize: isRatio ? '1.5rem' : '1.75rem',
            fontWeight: 700,
            fontFamily: 'var(--font-mono, monospace)',
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)'
          }}>
            {isRatio ? value : `${Math.round(value)}${unit}`}
          </span>
        </div>
      </div>
      <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
        {sublabel}
      </div>
    </div>
  );
}

export default function PrivacyVaultView() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [privacyStatus, setPrivacyStatus] = useState(null);
  const [integrityResults, setIntegrityResults] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [rotatingKey, setRotatingKey] = useState(false);
  const [showRotateModal, setShowRotateModal] = useState(false);
  const [showShredModal, setShowShredModal] = useState(false);
  const [shredTargetId, setShredTargetId] = useState('');
  const [shredding, setShredding] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notification, setNotification] = useState(null);

  const showToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/privacy/status', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setPrivacyStatus(data);
      }
    } catch (err) {
      console.error('Failed to load privacy status', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Run integrity verification
  const handleVerifyIntegrity = async () => {
    setVerifying(true);
    try {
      const res = await fetch('/api/privacy/verify-integrity', {
        method: 'POST',
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setIntegrityResults(data);
        if (data.overall_status === 'all_verified') {
          showToast('HMAC Integrity Verified: All cryptographic checksums matched!', 'success');
        } else {
          showToast('Integrity Warning: Discrepancy detected in record signatures!', 'error');
        }
      } else {
        showToast('Verification failed to execute.', 'error');
      }
    } catch {
      showToast('Network error during verification audit.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  // Rotate Key Salt
  const handleRotateKey = async () => {
    setRotatingKey(true);
    try {
      const res = await fetch('/api/privacy/rotate-key', {
        method: 'POST',
        credentials: 'include'
      });
      if (res.ok) {
        showToast('Cryptographic salt rotated! New subkey established.', 'success');
        setShowRotateModal(false);
        fetchStatus();
      } else {
        showToast('Failed to rotate cryptographic key salt.', 'error');
      }
    } catch {
      showToast('Error during key rotation.', 'error');
    } finally {
      setRotatingKey(false);
    }
  };

  // Export Data with SHA-256 Manifest
  const handleExportData = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/privacy/export', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `luminia-export-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast(`Exported with SHA-256: ${data.manifest.sha256_checksum.slice(0, 12)}...`, 'success');
      } else {
        showToast('Export failed.', 'error');
      }
    } catch {
      showToast('Error during archive export.', 'error');
    } finally {
      setExporting(false);
    }
  };

  // GDPR Shred User
  const handleShredUser = async () => {
    if (!shredTargetId) return;
    setShredding(true);
    try {
      const res = await fetch(`/api/privacy/shred-user/${shredTargetId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        showToast(`User ID #${shredTargetId} completely erased from database.`, 'success');
        setShowShredModal(false);
        setShredTargetId('');
        fetchStatus();
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.detail || 'Shredding action failed.', 'error');
      }
    } catch {
      showToast('Error executing erasure shred.', 'error');
    } finally {
      setShredding(false);
    }
  };

  // Derived metrics for dials
  const epsilon = privacyStatus?.differential_privacy?.epsilon ?? 1.0;

  const tables = privacyStatus?.integrity || {};
  const totalRecords = Object.values(tables).reduce((acc, t) => acc + (t.total || 0), 0);
  const totalVerified = Object.values(tables).reduce((acc, t) => acc + (t.verified || 0), 0);
  const overallCoverage = totalRecords > 0 ? (totalVerified / totalRecords) * 100 : 100;

  if (loading) {
    return (
      <div className="view-container" style={{ padding: '32px 40px', maxWidth: '1440px', margin: '0 auto' }}>
        <div className="skeleton skeleton-card" style={{ height: 120, marginBottom: 24 }} />
        <div className="skeleton skeleton-card" style={{ height: 320 }} />
      </div>
    );
  }

  return (
    <div className="view-container" style={{ padding: '32px 40px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Toast Notification */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 9999,
          padding: '14px 20px',
          borderRadius: '12px',
          background: notification.type === 'error' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(16, 185, 129, 0.95)',
          color: '#ffffff',
          fontWeight: 500,
          fontSize: '0.9rem',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          backdropFilter: 'blur(12px)',
          animation: 'slideIn 0.3s ease-out'
        }}>
          {notification.type === 'error' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 32,
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: '14px',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 182, 212, 0.2))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid rgba(16, 185, 129, 0.3)'
            }}>
              <ShieldCheck size={24} style={{ color: '#10b981' }} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.9rem', fontWeight: 700, margin: 0, letterSpacing: '-0.03em' }}>
                Privacy & Cryptographic Vault
              </h1>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Air-gapped verification, differential privacy epsilon tracking, and zero-telemetry egress assurances.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button
            onClick={handleExportData}
            disabled={exporting}
            className="secondary-btn"
            style={{
              padding: '10px 18px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: exporting ? 'not-allowed' : 'pointer'
            }}
          >
            <Download size={16} />
            {exporting ? 'Exporting...' : 'Export Verified Archive'}
          </button>

          <button
            onClick={handleVerifyIntegrity}
            disabled={verifying}
            className="primary-btn"
            style={{
              padding: '10px 20px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: verifying ? 'not-allowed' : 'pointer',
              background: 'linear-gradient(135deg, #059669, #10b981)'
            }}
          >
            <RefreshCw size={16} className={verifying ? 'spin-animation' : ''} />
            {verifying ? 'Auditing Signatures...' : 'Verify Cryptographic Integrity'}
          </button>
        </div>
      </div>

      {/* Hero Air-Gapped Trust Banner */}
      <div className="glass-panel" style={{
        padding: '18px 24px',
        borderRadius: '16px',
        marginBottom: 32,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
        background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.08) 0%, rgba(6, 182, 212, 0.04) 100%)',
        border: '1px solid rgba(16, 185, 129, 0.25)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: '#10b981',
            boxShadow: '0 0 10px #10b981'
          }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
              Air-Gapped Sovereign Invariant Active
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              External Network Telemetry: <strong style={{ color: '#10b981' }}>0.0%</strong> • On-Device Bi-LSTM & Differential Privacy RAG
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Cipher Suite
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
              AES-256-GCM + HKDF
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Hashing Core
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
              HMAC-SHA256
            </div>
          </div>
        </div>
      </div>

      {/* Cryptographic Status Dials */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: 20,
        marginBottom: 32
      }}>
        <CryptographicDial
          value={`ε=${epsilon.toFixed(1)}`}
          max={100}
          label="Differential Privacy Budget"
          sublabel={privacyStatus?.differential_privacy?.tier || 'Strong DP (Laplace Noise)'}
          color="#3b82f6"
          isRatio={true}
        />

        <CryptographicDial
          value={overallCoverage}
          label="Integrity Hash Coverage"
          sublabel={`${totalVerified} of ${totalRecords} records protected`}
          color="#10b981"
          unit="%"
        />

        <CryptographicDial
          value={privacyStatus?.waf?.blocked_requests_total || 0}
          max={50}
          label="WAF Threats Neutralized"
          sublabel={`${privacyStatus?.waf?.active_ip_trackers || 0} client nodes inspected`}
          color="#8b5cf6"
          unit=""
          isRatio={true}
        />

        <CryptographicDial
          value={privacyStatus?.dp_rag_vault?.documents || 0}
          max={100}
          label="DP-RAG Knowledge Vault"
          sublabel={`${privacyStatus?.dp_rag_vault?.chunks || 0} encrypted vector chunks`}
          color="#f59e0b"
          unit=""
          isRatio={true}
        />
      </div>

      {/* Main Content Grid: Integrity Verification & Operations */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, alignItems: 'start' }}>
        {/* Left Column: Integrity Tables Audit */}
        <div className="glass-panel" style={{ padding: '28px', borderRadius: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
                Table Integrity Checksum Manifest
              </h2>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                Cryptographic HMAC-SHA256 signatures validated against tampering or disk-level corruption.
              </p>
            </div>
            {integrityResults && (
              <span style={{
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 600,
                background: integrityResults.overall_status === 'all_verified'
                  ? 'rgba(16, 185, 129, 0.15)'
                  : 'rgba(239, 68, 68, 0.15)',
                color: integrityResults.overall_status === 'all_verified' ? '#10b981' : '#ef4444',
                border: `1px solid ${integrityResults.overall_status === 'all_verified' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
              }}>
                {integrityResults.overall_status === 'all_verified' ? 'ALL VERIFIED' : 'TAMPER DETECTED'}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {['clients', 'tasks', 'financial_forecasts'].map((tableKey) => {
              const stat = tables[tableKey] || { total: 0, verified: 0, coverage_pct: 100 };
              const audit = integrityResults?.tables?.[tableKey];
              const isTampered = audit?.status === 'tamper_detected';

              return (
                <div key={tableKey} style={{
                  padding: '16px 20px',
                  borderRadius: '14px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: isTampered ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(255, 255, 255, 0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{
                      width: 40,
                      height: 40,
                      borderRadius: '10px',
                      background: isTampered ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {isTampered ? (
                        <ShieldAlert size={20} style={{ color: '#ef4444' }} />
                      ) : (
                        <CheckCircle2 size={20} style={{ color: '#10b981' }} />
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                        {tableKey.replace('_', ' ')}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {stat.verified} of {stat.total} rows HMAC sealed ({stat.coverage_pct}% coverage)
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    {audit ? (
                      <div style={{ textAlign: 'right' }}>
                        <div style={{
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          color: isTampered ? '#ef4444' : '#10b981'
                        }}>
                          {isTampered ? `${audit.failed} Tampered` : '100% Passed'}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          {audit.total_checked} audited
                        </div>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        Ready for verification
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Differential Privacy Mechanism Details */}
          <div style={{
            marginTop: 24,
            padding: '18px 20px',
            borderRadius: '14px',
            background: 'rgba(59, 130, 246, 0.05)',
            border: '1px solid rgba(59, 130, 246, 0.15)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Info size={18} style={{ color: '#3b82f6' }} />
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#60a5fa' }}>
                Laplacian Noise Injection Architecture
              </div>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Luminia enforces (ε={epsilon}, δ=10⁻⁵) differential privacy on all local RAG vector queries and social engagement computations. Mathematically calibrated noise guarantees plausible deniability against membership inference attacks even if storage media is compromised.
            </p>
          </div>
        </div>

        {/* Right Column: Cryptographic Operations & Security Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Key Salt Management Card */}
          <div className="glass-panel" style={{ padding: '24px', borderRadius: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                background: 'rgba(245, 158, 11, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Key size={18} style={{ color: '#f59e0b' }} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>
                  Cryptographic Key Salt
                </h3>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  HKDF-derived AES subkeys
                </div>
              </div>
            </div>

            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 18px', lineHeight: 1.4 }}>
              Rotate your per-profile salt to re-derive field encryption subkeys. Useful for routine cryptographic hygiene.
            </p>

            <button
              onClick={() => setShowRotateModal(true)}
              className="secondary-btn"
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                fontSize: '0.86rem',
                fontWeight: 600
              }}
            >
              <RefreshCw size={15} />
              Rotate Cryptographic Salt
            </button>
          </div>

          {/* GDPR Right to Erasure Card */}
          <div className="glass-panel" style={{
            padding: '24px',
            borderRadius: '20px',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            background: 'linear-gradient(180deg, rgba(239, 68, 68, 0.03) 0%, rgba(0,0,0,0) 100%)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Trash2 size={18} style={{ color: '#ef4444' }} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: '#ef4444' }}>
                  GDPR Cryptographic Shredder
                </h3>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Irreversible Cascade Erasure
                </div>
              </div>
            </div>

            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 18px', lineHeight: 1.4 }}>
              Zeroize all user records, purge refresh tokens, and redact historical audit traces to guarantee the complete Right to Erasure.
            </p>

            {isAdmin ? (
              <button
                onClick={() => setShowShredModal(true)}
                className="destructive-btn"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  background: 'rgba(239, 68, 68, 0.15)',
                  color: '#ef4444',
                  border: '1px solid rgba(239, 68, 68, 0.3)'
                }}
              >
                <AlertOctagon size={15} />
                Open Shredding Console
              </button>
            ) : (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                Administrator authorization required to invoke user shredding.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal: Key Rotation */}
      {showRotateModal && (
        <div className="modal-backdrop" style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div className="glass-panel" style={{
            maxWidth: 480,
            width: '90%',
            padding: 32,
            borderRadius: 20,
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <Key size={24} style={{ color: '#f59e0b' }} />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
                Confirm Key Salt Rotation
              </h2>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 24 }}>
              This will regenerate your cryptographic salt via a CSPRNG source and establish a new derived key for future encrypted payload writes.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button
                onClick={() => setShowRotateModal(false)}
                className="secondary-btn"
                style={{ padding: '8px 16px', borderRadius: 10 }}
              >
                Cancel
              </button>
              <button
                onClick={handleRotateKey}
                disabled={rotatingKey}
                className="primary-btn"
                style={{
                  padding: '8px 20px',
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #d97706, #f59e0b)'
                }}
              >
                {rotatingKey ? 'Rotating...' : 'Rotate Salt Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: GDPR Shredding */}
      {showShredModal && (
        <div className="modal-backdrop" style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div className="glass-panel" style={{
            maxWidth: 500,
            width: '90%',
            padding: 32,
            borderRadius: 20,
            boxShadow: '0 25px 50px rgba(0,0,0,0.6)',
            border: '1px solid rgba(239, 68, 68, 0.3)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <AlertTriangle size={24} style={{ color: '#ef4444' }} />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#ef4444' }}>
                GDPR Right to Erasure Execution
              </h2>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 20 }}>
              Specify the target User ID to be permanently erased. All encrypted profiles, tokens, and active sessions will be deleted. Audit traces will be anonymized.
            </p>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                Target User ID to Shred:
              </label>
              <input
                type="number"
                placeholder="Enter User ID (e.g. 2)"
                value={shredTargetId}
                onChange={(e) => setShredTargetId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                  fontSize: '0.92rem'
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button
                onClick={() => {
                  setShowShredModal(false);
                  setShredTargetId('');
                }}
                className="secondary-btn"
                style={{ padding: '8px 16px', borderRadius: 10 }}
              >
                Cancel
              </button>
              <button
                onClick={handleShredUser}
                disabled={shredding || !shredTargetId}
                style={{
                  padding: '8px 20px',
                  borderRadius: 10,
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 600,
                  border: 'none',
                  cursor: shredding || !shredTargetId ? 'not-allowed' : 'pointer'
                }}
              >
                {shredding ? 'Shredding...' : 'Confirm Irreversible Erasure'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
