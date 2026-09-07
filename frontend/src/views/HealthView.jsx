import React, { useState, useEffect } from 'react';
import { Flame, Video, AlertCircle, Heart } from 'lucide-react';

export default function HealthView({ energyLimit, setEnergyLimit, scheduledEnergyPoints }) {
  const [enabled, setEnabled] = useState(true);
  const [currentLimit, setCurrentLimit] = useState(energyLimit || 20);
  const [ergoData, setErgoData] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const fetchErgo = async () => {
      try {
        const res = await fetch('/api/ergonomics/status');
        const data = await res.json();
        setErgoData(data);
      } catch (e) {
        console.error(e);
      }
    };
    fetchErgo();
    const interval = setInterval(fetchErgo, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSaveLimit = async () => {
    setEnergyLimit(currentLimit);
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: { daily_energy_limit: currentLimit.toString() } })
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 1500);
    } catch (e) {
      console.error(e);
    }
  };

  const energyUsed = scheduledEnergyPoints || 12;
  const usagePercentage = Math.min(100, Math.round((energyUsed / currentLimit) * 100));

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '680px', margin: '0 auto' }}>
      {/* 1. ENERGY MONITOR (Matching em-1.jpeg) */}
      <div style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '14px', letterSpacing: '-0.02em' }}>
          Energy Monitor
        </h2>

        {/* Hero Card */}
        <div className="card" style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '16px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'var(--solid-coral-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--solid-coral)',
              flexShrink: 0
            }}>
              <Flame size={20} />
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.5' }}>
              The energy monitor helps you get a better overview of what you can and cannot handle in terms of energy in a day, by calculating how much energy your schedule requires.
            </p>
          </div>

          {/* Toggle Switch */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '14px',
            marginBottom: '14px'
          }}>
            <div>
              <div style={{ fontWeight: '500', fontSize: '14px' }}>Enable Energy Monitor</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Set energy levels for tasks and track daily consumption.
              </div>
            </div>

            <button
              onClick={() => setEnabled(!enabled)}
              style={{
                width: '44px',
                height: '24px',
                borderRadius: '12px',
                background: enabled ? 'var(--solid-coral)' : 'var(--bg-subtle)',
                position: 'relative',
                transition: 'background 0.15s'
              }}
            >
              <div style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: '#fff',
                position: 'absolute',
                top: '3px',
                left: enabled ? '23px' : '3px',
                transition: 'left 0.15s'
              }} />
            </button>
          </div>

          {/* Stepper (Matching em-1.jpeg) */}
          <div style={{
            background: 'var(--bg-input)',
            borderRadius: 'var(--radius-sm)',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '14px', fontWeight: '500' }}>Daily Limit:</span>
              <span style={{ fontSize: '18px', fontWeight: '700', color: 'var(--solid-coral)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                <Flame size={16} /> {currentLimit}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-surface)', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-subtle)' }}>
                <button
                  onClick={() => setCurrentLimit(Math.max(5, currentLimit - 1))}
                  style={{ padding: '6px 12px', fontSize: '14px', fontWeight: '600' }}
                >
                  −
                </button>
                <span style={{ width: '28px', textAlign: 'center', fontWeight: '600', fontSize: '13px' }}>
                  {currentLimit}
                </span>
                <button
                  onClick={() => setCurrentLimit(Math.min(50, currentLimit + 1))}
                  style={{ padding: '6px 12px', fontSize: '14px', fontWeight: '600' }}
                >
                  +
                </button>
              </div>

              <button className="btn-primary" onClick={handleSaveLimit} style={{ padding: '6px 12px', fontSize: '12px' }}>
                {savedSuccess ? 'Saved' : 'Set Limit'}
              </button>
            </div>
          </div>

          {/* Solid Progress Bar */}
          <div style={{ marginTop: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Today's Cognitive Load</span>
              <span style={{ fontWeight: '600', color: usagePercentage > 90 ? '#ef4444' : 'var(--solid-coral)' }}>
                {energyUsed} / {currentLimit} pts ({usagePercentage}%)
              </span>
            </div>
            <div style={{ height: '8px', background: 'var(--bg-input)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{
                width: `${usagePercentage}%`,
                height: '100%',
                background: usagePercentage > 90 ? '#ef4444' : 'var(--solid-coral)',
                borderRadius: '4px'
              }} />
            </div>
          </div>
        </div>

        {/* How it works (Matching em-2.jpeg) */}
        <div className="card">
          <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '12px' }}>How it works</h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              <Flame size={15} color="var(--solid-coral)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p>Set a low, medium, or high energy requirement for tasks to calculate required points.</p>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <Heart size={15} color="var(--solid-green)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p>Tasks that give back energy help maintain reserves throughout the day.</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. OPENCV ERGONOMICS */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600' }}>
              Ergonomic & Posture Monitor
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Passive on-device posture and eye fatigue tracking.
            </p>
          </div>

          <button 
            className="btn-secondary"
            onClick={() => setCameraActive(!cameraActive)}
            style={{ padding: '6px 12px', fontSize: '11px' }}
          >
            <Video size={13} color={cameraActive ? 'var(--solid-green)' : 'var(--text-muted)'} />
            <span>{cameraActive ? 'Active' : 'Enable Camera'}</span>
          </button>
        </div>

        <div className="dashboard-grid">
          <div className="card">
            <span className="metric-label">Posture Alignment</span>
            <div className="metric-value" style={{ color: ergoData?.posture_status?.includes('Slouch') ? '#ef4444' : 'var(--solid-green)' }}>
              {ergoData?.posture_status || 'Upright'}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Tilt: {ergoData?.tilt_angle_degrees || 2.4}°
            </div>
          </div>

          <div className="card">
            <span className="metric-label">Blink Frequency</span>
            <div className="metric-value" style={{ color: (ergoData?.blink_rate_bpm || 15) < 12 ? '#f59e0b' : 'var(--solid-green)' }}>
              {ergoData?.blink_rate_bpm || 15} bpm
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {(ergoData?.blink_rate_bpm || 15) < 12 ? 'Digital stare detected' : 'Optimal'}
            </div>
          </div>

          <div className="card">
            <span className="metric-label">Screen Distance</span>
            <div className="metric-value" style={{ color: 'var(--solid-blue)' }}>
              {ergoData?.distance_status || 'Optimal'}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Score: {ergoData?.ergonomic_score || 94}/100
            </div>
          </div>
        </div>

        {ergoData?.alerts && ergoData.alerts.length > 0 && (
          <div style={{
            marginTop: '12px',
            padding: '10px 14px',
            background: 'var(--solid-amber-subtle)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            borderRadius: 'var(--radius-xs)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--solid-amber)',
            fontSize: '12px'
          }}>
            <AlertCircle size={14} style={{ flexShrink: 0 }} />
            <span>{ergoData.alerts[0]}</span>
          </div>
        )}
      </div>
    </div>
  );
}
