import React, { useState, useEffect } from 'react';
import { ShieldCheck, Check } from 'lucide-react';

export default function HealthView({ energyLimit, setEnergyLimit, scheduledEnergyPoints }) {
  const [enabled, setEnabled] = useState(true);
  const [currentLimit, setCurrentLimit] = useState(energyLimit || 20);
  const [ergoData, setErgoData] = useState(null);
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
      {/* View Header */}
      <div style={{ marginBottom: 'var(--space-5)' }}>
        <div style={{ fontSize: 'var(--text-footnote)', fontWeight: '500', color: 'var(--apple-blue)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Wellbeing
        </div>
        <h2 style={{ fontSize: 'var(--text-title-1)', fontWeight: '700', letterSpacing: '-0.025em', color: 'var(--label-primary)', marginTop: '2px' }}>
          Physical & Cognitive Health
        </h2>
      </div>

      {/* 1. ENERGY MONITOR (Apple Health Ring / Budget) */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <div>
            <span className="card-title">Daily Energy Budget</span>
            <p className="card-subtitle">Caps cognitive load to prevent late-day exhaustion</p>
          </div>
          <button 
            className={`apple-switch ${enabled ? 'checked' : ''}`}
            onClick={() => setEnabled(!enabled)}
            title="Toggle Energy Monitor"
            aria-label="Toggle Energy Monitor"
          >
            <div className="apple-switch-knob" />
          </button>
        </div>

        {/* Progress Display */}
        <div style={{ margin: 'var(--space-5) 0 var(--space-4) 0' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)' }}>
              <span style={{ fontSize: 'var(--text-title-1)', fontWeight: '700', color: 'var(--label-primary)' }}>
                {energyUsed}
              </span>
              <span style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-secondary)' }}>
                / {currentLimit} Energy Points allocated
              </span>
            </div>
            <span style={{ 
              fontSize: 'var(--text-headline)', 
              fontWeight: '600', 
              color: usagePercentage > 85 ? 'var(--apple-orange)' : 'var(--apple-blue)' 
            }}>
              {usagePercentage}%
            </span>
          </div>

          <div style={{ height: '8px', backgroundColor: 'var(--system-fill)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${usagePercentage}%`,
              backgroundColor: usagePercentage > 85 ? 'var(--apple-orange)' : 'var(--apple-blue)',
              borderRadius: '4px',
              transition: 'width var(--transition-base)'
            }} />
          </div>
        </div>

        {/* Energy Limit Stepper / Slider */}
        <div style={{
          borderTop: '1px solid var(--separator)',
          paddingTop: 'var(--space-4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontSize: 'var(--text-subheadline)', fontWeight: '500', color: 'var(--label-primary)' }}>
              Target Energy Ceiling
            </div>
            <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
              Adjust based on current vitality level
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              <button 
                className="btn-secondary" 
                onClick={() => setCurrentLimit(Math.max(10, currentLimit - 2))}
                style={{ width: '32px', height: '32px', padding: 0 }}
              >
                -
              </button>
              <span style={{ 
                minWidth: '40px', 
                textAlign: 'center', 
                fontWeight: '600', 
                fontSize: 'var(--text-headline)',
                fontVariantNumeric: 'tabular-nums' 
              }}>
                {currentLimit}
              </span>
              <button 
                className="btn-secondary" 
                onClick={() => setCurrentLimit(Math.min(30, currentLimit + 2))}
                style={{ width: '32px', height: '32px', padding: 0 }}
              >
                +
              </button>
            </div>

            <button 
              className="btn-primary" 
              onClick={handleSaveLimit}
              style={{ fontSize: 'var(--text-footnote)' }}
            >
              {savedSuccess ? <Check size={14} /> : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* 2. ERGONOMIC & POSTURE MONITOR (Apple Vision / On-Device OpenCV) */}
      <div className="card">
        <div className="card-header">
          <div>
            <span className="card-title">Ergonomic Posture & Eye Fatigue</span>
            <p className="card-subtitle">On-device OpenCV telemetry without video storage or cloud streaming</p>
          </div>
          <span style={{
            fontSize: 'var(--text-caption)',
            color: 'var(--apple-green)',
            backgroundColor: 'var(--apple-green-subtle)',
            padding: '2px 8px',
            borderRadius: 'var(--radius-xs)',
            fontWeight: '600'
          }}>
            Active
          </span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 'var(--space-3)',
          marginTop: 'var(--space-4)',
          marginBottom: 'var(--space-5)'
        }}>
          {/* Posture Status */}
          <div style={{
            padding: 'var(--space-4)',
            backgroundColor: 'var(--system-fill)',
            borderRadius: 'var(--radius-control)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)', marginBottom: '4px' }}>
              Head Posture
            </div>
            <div style={{ fontSize: 'var(--text-headline)', fontWeight: '600', color: 'var(--apple-green)' }}>
              {ergoData?.posture_status || "Good / Upright"}
            </div>
            <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--label-tertiary)', marginTop: '2px' }}>
              Tilt: {ergoData?.tilt_angle_degrees || "2.4"}&deg;
            </div>
          </div>

          {/* Screen Distance */}
          <div style={{
            padding: 'var(--space-4)',
            backgroundColor: 'var(--system-fill)',
            borderRadius: 'var(--radius-control)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)', marginBottom: '4px' }}>
              Display Distance
            </div>
            <div style={{ fontSize: 'var(--text-headline)', fontWeight: '600', color: 'var(--label-primary)' }}>
              {ergoData?.distance_status || "~60cm"}
            </div>
            <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--apple-blue)', marginTop: '2px' }}>
              Optimal Range
            </div>
          </div>

          {/* Blink Rate */}
          <div style={{
            padding: 'var(--space-4)',
            backgroundColor: 'var(--system-fill)',
            borderRadius: 'var(--radius-control)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)', marginBottom: '4px' }}>
              Blink Frequency
            </div>
            <div style={{ fontSize: 'var(--text-headline)', fontWeight: '600', color: 'var(--label-primary)' }}>
              {ergoData?.blink_rate_bpm || "15.0"}
            </div>
            <div style={{ fontSize: 'var(--text-caption-2)', color: 'var(--label-tertiary)', marginTop: '2px' }}>
              Blinks / minute
            </div>
          </div>
        </div>

        {/* 20-20-20 Rule Guidance */}
        <div style={{
          padding: 'var(--space-3) var(--space-4)',
          backgroundColor: 'var(--system-fill)',
          borderRadius: 'var(--radius-control)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)'
        }}>
          <ShieldCheck size={16} color="var(--apple-blue)" strokeWidth={2} />
          <p style={{ fontSize: 'var(--text-footnote)', color: 'var(--label-secondary)', lineHeight: '1.4' }}>
            <strong>20-20-20 Eye Rest:</strong> Every 20 minutes, look at an object 20 feet away for 20 seconds to minimize digital eye strain.
          </p>
        </div>
      </div>
    </div>
  );
}
