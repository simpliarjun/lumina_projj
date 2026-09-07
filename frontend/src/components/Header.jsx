import React from 'react';
import { Shield, Flame, Activity } from 'lucide-react';

export default function Header({ energyData, burnoutData }) {
  const riskLevel = burnoutData?.warning_level || 'normal';
  const riskScore = burnoutData?.risk_score !== undefined ? (burnoutData.risk_score * 100).toFixed(0) : '14';
  
  return (
    <header className="app-header">
      <div className="header-brand">
        <div className="header-logo">
          L
        </div>
        <div className="header-title-wrap">
          <h1>Luminia</h1>
        </div>
      </div>

      <div className="header-badges">
        {/* Local Sovereign Badge */}
        <div className="badge-pill badge-privacy" title="All models run on local hardware">
          <Shield size={12} />
          <span>Local AI</span>
        </div>

        {/* Bi-LSTM Burnout Risk */}
        <div 
          className="badge-pill" 
          style={{
            background: riskLevel === 'alert' ? '#2d1414' : riskLevel === 'warning' ? '#2c2010' : '#14213d',
            color: riskLevel === 'alert' ? '#ef4444' : riskLevel === 'warning' ? '#f59e0b' : '#3b82f6',
            border: `1px solid ${riskLevel === 'alert' ? 'rgba(239, 68, 68, 0.3)' : riskLevel === 'warning' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`
          }}
          title="2-layer Bi-LSTM burnout probability"
        >
          <Activity size={12} />
          <span>Risk: {riskScore}%</span>
        </div>

        {/* Energy Budget */}
        <div className="badge-pill badge-energy" title="Daily Energy Limit">
          <Flame size={12} />
          <span>{energyData?.used || 12} / {energyData?.limit || 20}</span>
        </div>
      </div>
    </header>
  );
}
