import React, { useState, useEffect } from 'react';
import { Bell, Shield, Moon, Sun, Check, Volume2 } from 'lucide-react';

export default function SettingsView({ settings, theme, onToggleTheme, onUpdateSettings }) {
  const [localSettings, setLocalSettings] = useState(settings || {});
  const [savedMessage, setSavedMessage] = useState(false);

  // SM-04 fix: useEffect instead of setState-during-render anti-pattern
  useEffect(() => {
    setLocalSettings(settings || {});
  }, [settings]);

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

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
        <div>
          <div style={{ fontSize: 'var(--text-footnote)', fontWeight: '500', color: 'var(--apple-blue)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Preferences
          </div>
          <h2 style={{ fontSize: 'var(--text-title-1)', fontWeight: '700', letterSpacing: '-0.025em', color: 'var(--label-primary)', marginTop: '2px' }}>
            System Settings
          </h2>
        </div>

        {savedMessage && (
          <span style={{
            fontSize: 'var(--text-caption)',
            color: 'var(--apple-green)',
            backgroundColor: 'var(--apple-green-subtle)',
            padding: '4px 10px',
            borderRadius: 'var(--radius-pill)',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-1)'
          }}>
            <Check size={13} strokeWidth={2.5} /> Saved
          </span>
        )}
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <span className="card-title">Appearance</span>
        <p className="card-subtitle" style={{ marginBottom: 'var(--space-4)' }}>
          Choose between signature Apple clean off-white or OLED black elevation
        </p>

        <div className="segmented-control">
          <button
            className={`segmented-option ${theme === 'light' ? 'active' : ''}`}
            onClick={() => { if (theme !== 'light') onToggleTheme(); }}
            style={{ gap: 'var(--space-2)' }}
          >
            <Sun size={15} />
            <span>Light</span>
          </button>
          <button
            className={`segmented-option ${theme === 'dark' ? 'active' : ''}`}
            onClick={() => { if (theme !== 'dark') onToggleTheme(); }}
            style={{ gap: 'var(--space-2)' }}
          >
            <Moon size={15} />
            <span>Dark</span>
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
          <Bell size={16} color="var(--apple-blue)" strokeWidth={2} />
          <span className="card-title">Notifications & Haptics</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-3) 0',
            borderBottom: '1px solid var(--separator)'
          }}>
            <div>
              <div style={{ fontSize: 'var(--text-subheadline)', fontWeight: '500', color: 'var(--label-primary)' }}>
                Allow Notifications
              </div>
              <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
                Schedule alerts and focus milestones
              </div>
            </div>
            <button
              className={`apple-switch ${localSettings.notifications_enabled === 'true' ? 'checked' : ''}`}
              onClick={() => handleToggle('notifications_enabled')}
              aria-label="Allow notifications"
            >
              <div className="apple-switch-knob" />
            </button>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-3) 0',
            borderBottom: '1px solid var(--separator)'
          }}>
            <span style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-primary)' }}>
              At start of scheduled tasks
            </span>
            <button
              className={`apple-switch ${localSettings.alert_at_start === 'true' ? 'checked' : ''}`}
              onClick={() => handleToggle('alert_at_start')}
              aria-label="Alert at start"
            >
              <div className="apple-switch-knob" />
            </button>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-3) 0',
            borderBottom: '1px solid var(--separator)'
          }}>
            <span style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-primary)' }}>
              5 minutes before focus session
            </span>
            <button
              className={`apple-switch ${localSettings.alert_5_min_before === 'true' ? 'checked' : ''}`}
              onClick={() => handleToggle('alert_5_min_before')}
              aria-label="Alert 5 min before"
            >
              <div className="apple-switch-knob" />
            </button>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-3) 0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <Volume2 size={15} color="var(--label-secondary)" />
              <span style={{ fontSize: 'var(--text-subheadline)', color: 'var(--label-primary)' }}>
                Alert Tone
              </span>
            </div>
            <select
              value={localSettings.alert_sound || 'chime'}
              onChange={(e) => handleChange('alert_sound', e.target.value)}
              style={{ fontSize: 'var(--text-caption)', padding: '6px 12px', borderRadius: 'var(--radius-control)' }}
            >
              <option value="chime">Chime (Default)</option>
              <option value="bell">Electronic Bell</option>
              <option value="ping">Glass Ping</option>
              <option value="silent">Silent / Haptic</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <span className="card-title">Chronotype & Circadian Energy</span>
        <p className="card-subtitle" style={{ marginBottom: 'var(--space-4)' }}>
          Aligns task complexity with biological focus windows
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {[
            { id: "Morning Lark", label: "Morning Lark", peak: "Peak cognitive focus: 08:00 – 13:00" },
            { id: "Third Bird", label: "Third Bird (Balanced)", peak: "Peak cognitive focus: 10:00 – 16:00" },
            { id: "Night Owl", label: "Night Owl", peak: "Peak cognitive focus: 16:00 – 22:00" }
          ].map(chrono => {
            const isSelected = (localSettings.chronotype || "Morning Lark").startsWith(chrono.id);
            return (
              <div
                key={chrono.id}
                onClick={() => handleChange('chronotype', chrono.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-3) var(--space-4)',
                  backgroundColor: 'var(--system-fill)',
                  borderRadius: 'var(--radius-control)',
                  cursor: 'pointer',
                  border: isSelected ? '1px solid var(--apple-blue)' : '1px solid transparent'
                }}
              >
                <div>
                  <div style={{ fontSize: 'var(--text-subheadline)', fontWeight: '600', color: 'var(--label-primary)' }}>
                    {chrono.label}
                  </div>
                  <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
                    {chrono.peak}
                  </div>
                </div>

                {isSelected && (
                  <Check size={16} color="var(--apple-blue)" strokeWidth={2.5} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ marginTop: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
          <Shield size={16} color="var(--apple-blue)" strokeWidth={2} />
          <span className="card-title">Sovereign Privacy Architecture</span>
        </div>
        <p className="card-subtitle" style={{ marginBottom: 'var(--space-4)' }}>
          All weights and inference run entirely on device. No telemetry leaves this hardware.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-3) 0', borderTop: '1px solid var(--separator)' }}>
          <div>
            <div style={{ fontSize: 'var(--text-subheadline)', fontWeight: '500', color: 'var(--label-primary)' }}>
              Differential Privacy Parameter (&epsilon;)
            </div>
            <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
              Bound for Exponential Mechanism queries
            </div>
          </div>
          <span style={{ fontSize: 'var(--text-headline)', fontWeight: '700', color: 'var(--apple-blue)' }}>
            {localSettings.dp_epsilon || '1.0'}
          </span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
          <span className="card-title">Data Portability</span>
        </div>
        <p className="card-subtitle" style={{ marginBottom: 'var(--space-4)' }}>
          Export your entire local dataset as a JSON backup or import a previous backup to restore your sovereign state.
        </p>

        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <button 
            className="btn-primary" 
            onClick={async () => {
              const res = await fetch('/api/settings/export');
              const data = await res.json();
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `luminia_backup_${new Date().toISOString().split('T')[0]}.json`;
              a.click();
            }}
          >
            Export JSON Backup
          </button>
          
          <label className="btn-secondary" style={{ cursor: 'pointer', margin: 0 }}>
            Import Backup
            <input 
              type="file" 
              accept=".json" 
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const text = await file.text();
                try {
                  const payload = JSON.parse(text);
                  await fetch('/api/settings/import', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                  });
                  window.location.reload();
                } catch (err) {
                  alert("Failed to parse or import backup file.");
                }
              }}
            />
          </label>
        </div>
      </div>

    </div>
  );
}
