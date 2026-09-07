import React, { useState } from 'react';
import { Bell, Shield, Sliders, Volume2, CheckCircle2 } from 'lucide-react';

export default function SettingsView({ settings, onUpdateSettings }) {
  const [localSettings, setLocalSettings] = useState(settings || {});
  const [savedMessage, setSavedMessage] = useState(false);

  const [prevSettings, setPrevSettings] = useState(settings);
  if (settings !== prevSettings) {
    setPrevSettings(settings);
    setLocalSettings(settings || {});
  }

  const handleToggle = (key) => {
    const val = localSettings[key] === 'true' ? 'false' : 'true';
    const updated = { ...localSettings, [key]: val };
    setLocalSettings(updated);
    onUpdateSettings(updated);
    showNotice();
  };

  const handleChange = (key, val) => {
    const updated = { ...localSettings, [key]: val };
    setLocalSettings(updated);
    onUpdateSettings(updated);
    showNotice();
  };

  const showNotice = () => {
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 1200);
  };

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '640px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: '700', letterSpacing: '-0.02em' }}>Settings</h2>
        {savedMessage && (
          <span style={{ fontSize: '12px', color: 'var(--solid-green)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={13} /> Saved
          </span>
        )}
      </div>

      {/* Notifications (Matching notifications&alerts-1.jpeg) */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Bell size={16} color="var(--solid-coral)" />
          <h3 style={{ fontSize: '15px', fontWeight: '600' }}>Notifications & Alerts</h3>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
          Alerts remind you about upcoming tasks so you don't forget about them.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Enabled on this device</span>
            <input 
              type="checkbox" 
              checked={localSettings.notifications_enabled === 'true'} 
              onChange={() => handleToggle('notifications_enabled')}
              style={{ width: '16px', height: '16px', accentColor: 'var(--solid-coral)' }}
            />
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>At start of tasks</span>
            <input 
              type="checkbox" 
              checked={localSettings.alert_at_start === 'true'} 
              onChange={() => handleToggle('alert_at_start')}
              style={{ width: '15px', height: '15px', accentColor: 'var(--solid-coral)' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>At end of tasks</span>
            <input 
              type="checkbox" 
              checked={localSettings.alert_at_end === 'true'} 
              onChange={() => handleToggle('alert_at_end')}
              style={{ width: '15px', height: '15px', accentColor: 'var(--solid-coral)' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>5 minutes before start</span>
            <input 
              type="checkbox" 
              checked={localSettings.alert_5_min_before === 'true'} 
              onChange={() => handleToggle('alert_5_min_before')}
              style={{ width: '15px', height: '15px', accentColor: 'var(--solid-coral)' }}
            />
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Volume2 size={14} color="var(--text-muted)" />
              <span>Alert Sound</span>
            </div>
            <select 
              value={localSettings.alert_sound || 'Nudge'} 
              onChange={e => handleChange('alert_sound', e.target.value)}
              style={{ padding: '4px 8px', fontSize: '12px' }}
            >
              <option value="Nudge">Nudge</option>
              <option value="Chime">Soft Chime</option>
              <option value="Bell">Bell</option>
              <option value="Mute">Mute</option>
            </select>
          </div>
        </div>
      </div>

      {/* AI & Chronotype */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Sliders size={16} color="var(--solid-blue)" />
          <h3 style={{ fontSize: '15px', fontWeight: '600' }}>Inference & Schedule</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <span className="form-label">Chronotype Focus Profile</span>
            <select 
              value={localSettings.chronotype || 'Morning Lark'} 
              onChange={e => handleChange('chronotype', e.target.value)}
              style={{ width: '100%' }}
            >
              <option value="Morning Lark (Peak: 08:00 - 13:00)">Morning Lark (Peak: 08:00 - 13:00)</option>
              <option value="Night Owl (Peak: 17:00 - 22:00)">Night Owl (Peak: 17:00 - 22:00)</option>
              <option value="Bi-Phasic (Peaks: 10:00 & 19:00)">Bi-Phasic (Peaks: 10:00 & 19:00)</option>
            </select>
          </div>

          <div>
            <span className="form-label">Differential Privacy (ε)</span>
            <input 
              type="number" 
              step="0.1" 
              min="0.5" 
              max="4.0" 
              value={localSettings.dp_epsilon || '1.0'} 
              onChange={e => handleChange('dp_epsilon', e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
        </div>
      </div>

      {/* Diagnostics */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Shield size={16} color="var(--solid-green)" />
          <h3 style={{ fontSize: '15px', fontWeight: '600' }}>Local Sovereign Runtime</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Execution Environment</span>
            <span style={{ fontWeight: '500', color: 'var(--solid-green)' }}>100% On-Device</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>External Network Calls</span>
            <span style={{ fontWeight: '500' }}>0 (Air-Gapped)</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Burnout Model</span>
            <span style={{ fontWeight: '500' }}>PyTorch 2-Layer Bi-LSTM</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Relational Persistence</span>
            <span style={{ fontWeight: '500' }}>SQLite Embedded (`luminia.db`)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
