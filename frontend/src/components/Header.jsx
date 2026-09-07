import React from 'react';
import { Shield, Flame, Activity, Sun, Moon } from 'lucide-react';

export default function Header({ theme, onToggleTheme, energyData, burnoutData }) {
  const riskLevel = burnoutData?.warning_level || 'normal';
  const riskScore = burnoutData?.risk_score !== undefined ? (burnoutData.risk_score * 100).toFixed(0) : '14';
  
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
        {/* Sovereign Air-Gapped Indicator */}
        <div className="header-pill" title="Air-gapped on-device neural processing">
          <Shield size={13} strokeWidth={2} />
          <span>Local Engine</span>
        </div>

        {/* Bi-LSTM Burnout State */}
        <div 
          className={`header-pill ${riskLevel === 'alert' ? 'accent-red' : riskLevel === 'warning' ? 'accent-orange' : 'accent-blue'}`}
          title="2-Layer Bi-LSTM Continuous Fatigue Probability"
        >
          <Activity size={13} strokeWidth={2} />
          <span>Fatigue: {riskScore}%</span>
        </div>

        {/* Energy Budget */}
        <div className="header-pill" title="Daily Energy Allocation">
          <Flame size={13} strokeWidth={2} color="var(--apple-orange)" />
          <span>{energyData?.used || 12} / {energyData?.limit || 20} EP</span>
        </div>

        {/* Light / Dark Mode Toggle */}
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
