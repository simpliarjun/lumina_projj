import React from 'react';
import { Shield, Flame, Activity, Sun, Moon } from 'lucide-react';

export default function Header({ theme, onToggleTheme, energyData, burnoutData }) {
  const riskLevel = burnoutData?.warning_level || 'normal';
  // HM-07 fix: null fallback instead of magic '14'; show '—' while loading
  const riskScore = burnoutData?.risk_score !== undefined ? (burnoutData.risk_score * 100).toFixed(0) : null;
  // PP-03/PP-04 fix: use 'Capacity' label and ambient orange (never red) for high load
  const capacityLabel = riskLevel === 'alert' ? 'High Load' : riskLevel === 'warning' ? 'Elevated' : 'Balanced';
  const capacityPillClass = riskLevel === 'alert' || riskLevel === 'warning' ? 'accent-orange' : 'accent-blue';

  return (
    <header className="app-header">
      <div className="header-brand">
        <div className="header-logo" aria-hidden="true">
          L
        </div>
        <div className="header-title-wrap">
          <h1>Luminia</h1>
        </div>
      </div>

      <div className="header-actions">

        <div className="header-pill" title="Air-gapped on-device neural processing">
          <Shield size={13} strokeWidth={2} />
          <span>Local Engine</span>
        </div>

        <div
          className={`header-pill ${capacityPillClass}`}
          title="Capacity Load — Bi-LSTM telemetry-based pacing signal"
        >
          <Activity size={13} strokeWidth={2} />
          <span>Capacity: {riskScore !== null ? `${riskScore}% · ${capacityLabel}` : capacityLabel}</span>
        </div>

        <div className="header-pill" title="Daily Energy Allocation">
          <Flame size={13} strokeWidth={2} color="var(--apple-orange)" />
          {/* HM-07: use ?? 0 so a zero-task day shows 0 not a magic fallback */}
          <span>{(energyData?.used ?? 0)} / {energyData?.limit || 20} EP</span>
        </div>

        <button
          onClick={onToggleTheme}
          className="theme-toggle-btn"
          id="btn-theme-toggle"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          aria-label="Toggle display appearance"
        >
          {theme === 'light' ? (
            <Moon size={15} strokeWidth={2} />
          ) : (
            <Sun size={15} strokeWidth={2} />
          )}
        </button>
      </div>
    </header>
  );
}
