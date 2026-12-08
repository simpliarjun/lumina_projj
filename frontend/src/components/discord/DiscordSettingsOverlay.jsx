import React, { useState } from 'react';
import FocusTrap from 'focus-trap-react';
import { X, User, Palette, Zap, Bell, LogOut } from 'lucide-react';
import { getDisplayName } from './discordConstants';

function SettingsDialogContent({
  onClose,
  initialTab = 'account',
  user,
  settings = {},
  onUpdateSettings,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [energyBudget, setEnergyBudget] = useState(
    settings?.daily_energy_limit ?? settings?.daily_energy_budget ?? 20
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    settings?.notifications_enabled !== 'false' && settings?.notifications_enabled !== false
  );
  const [statusFeedback, setStatusFeedback] = useState(null);

  const displayName = getDisplayName(user, 'Sovereign Operator');
  const email = user?.email || 'operator@lumina.local';
  const initialChar = displayName.charAt(0).toUpperCase();

  const handleSaveEnergy = async (e) => {
    e.preventDefault();
    setStatusFeedback(null);
    if (onUpdateSettings) {
      const ok = await onUpdateSettings({ daily_energy_limit: String(energyBudget) });
      if (ok === false) {
        setStatusFeedback({ type: 'error', text: 'Failed to save energy budget.' });
      } else {
        setStatusFeedback({ type: 'success', text: 'Energy budget updated.' });
      }
    }
  };

  const handleToggleNotifications = async (checked) => {
    const prev = notificationsEnabled;
    setNotificationsEnabled(checked);
    setStatusFeedback(null);
    if (onUpdateSettings) {
      const ok = await onUpdateSettings({ notifications_enabled: String(checked) });
      if (ok === false) {
        setNotificationsEnabled(prev);
        setStatusFeedback({ type: 'error', text: 'Failed to update notification setting.' });
      } else {
        setStatusFeedback({
          type: 'success',
          text: checked ? 'Audio & system notifications enabled.' : 'Notifications muted.',
        });
      }
    }
  };

  const tabs = [
    { id: 'account', label: 'My Account', icon: User, section: 'USER SETTINGS' },
    { id: 'appearance', label: 'Appearance', icon: Palette, section: 'USER SETTINGS' },
    { id: 'cpl', label: 'Energy & CPL', icon: Zap, section: 'APP SETTINGS' },
    { id: 'notifications', label: 'Notifications', icon: Bell, section: 'APP SETTINGS' },
  ];

  const userTabs = tabs.filter((t) => t.section === 'USER SETTINGS');
  const appTabs = tabs.filter((t) => t.section === 'APP SETTINGS');

  return (
    <FocusTrap
      focusTrapOptions={{
        allowOutsideClick: true,
        escapeDeactivates: true,
        onDeactivate: onClose,
      }}
    >
      <div
        className="discord-settings-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="User Settings"
      >
        <nav className="discord-settings-sidebar" aria-label="Settings Navigation">
          <div className="discord-settings-sidebar-inner">
            <div className="discord-settings-section-header">User Settings</div>
            <div role="tablist" aria-label="User settings tabs" aria-orientation="vertical">
              {userTabs.map((tab) => {
                const Icon = tab.icon;
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`settings-tab-${tab.id}`}
                    aria-controls="settings-active-tabpanel"
                    aria-selected={selected}
                    className={`discord-settings-tab-btn ${selected ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setStatusFeedback(null);
                    }}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="discord-settings-divider" role="separator" />
            <div className="discord-settings-section-header">App Settings</div>
            <div role="tablist" aria-label="Application settings tabs" aria-orientation="vertical">
              {appTabs.map((tab) => {
                const Icon = tab.icon;
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`settings-tab-${tab.id}`}
                    aria-controls="settings-active-tabpanel"
                    aria-selected={selected}
                    className={`discord-settings-tab-btn ${selected ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setStatusFeedback(null);
                    }}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="discord-settings-divider" role="separator" />

            <button
              type="button"
              className="discord-settings-tab-btn tab-btn-danger"
              onClick={() => {
                onClose();
                if (onLogout) onLogout();
              }}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </div>
        </nav>

        <div className="discord-settings-content">
          <div
            className="discord-settings-content-inner"
            id="settings-active-tabpanel"
            role="tabpanel"
            aria-labelledby={`settings-tab-${activeTab}`}
          >
            {activeTab === 'account' && (
              <div>
                <h2 className="discord-settings-title">My Account</h2>
                <div className="discord-settings-card">
                  <div className="discord-settings-account-header">
                    <div className="discord-settings-avatar" aria-hidden="true">
                      {initialChar}
                    </div>
                    <div>
                      <div className="discord-settings-user-name">{displayName}</div>
                      <div className="discord-settings-user-email">{email}</div>
                    </div>
                  </div>
                  <div className="discord-settings-info-box">
                    <div className="discord-settings-info-row">
                      <span className="discord-settings-label" style={{ marginBottom: 0 }}>
                        Role
                      </span>
                      <span className="discord-settings-val">{user?.role || 'user'}</span>
                    </div>
                    <div className="discord-settings-info-row">
                      <span className="discord-settings-label" style={{ marginBottom: 0 }}>
                        Vault Status
                      </span>
                      <span className="discord-settings-val">Local SQLite Sovereign Node</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div>
                <h2 className="discord-settings-title">Appearance</h2>
                <div className="discord-settings-card">
                  <div className="discord-settings-label">Locked Palette</div>
                  <p className="discord-settings-sublabel">
                    Lumina enforces the Discord Ash Dark palette globally to prevent contrast regressions
                    during multi-hour operational sprints.
                  </p>
                  <div className="discord-theme-choice-active">
                    <div className="discord-theme-radio" aria-hidden="true">
                      <div className="discord-theme-radio-dot" />
                    </div>
                    <div>
                      <div className="discord-theme-name">Discord Ash Dark (Standard)</div>
                      <div className="discord-theme-desc">
                        Rail #1E1F22, Sidebar #2B2D31, Canvas #313338, Accent Blurple #5865F2
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'cpl' && (
              <form onSubmit={handleSaveEnergy}>
                <h2 className="discord-settings-title">Energy &amp; CPL Engine</h2>
                <div className="discord-settings-card">
                  <label htmlFor="settings-energy-budget" className="discord-settings-label" style={{ display: 'block' }}>
                    Daily Energy Budget Points
                  </label>
                  <p className="discord-settings-sublabel">
                    Used by the Cognitive Priority Layer to balance heavy creative blocks against
                    burnout recovery thresholds.
                  </p>
                  <input
                    id="settings-energy-budget"
                    type="number"
                    min={5}
                    max={60}
                    className="discord-settings-input"
                    aria-label="Daily Energy Budget Points"
                    value={energyBudget}
                    onChange={(e) => setEnergyBudget(e.target.value)}
                  />
                  <div className="discord-settings-pill-row">
                    <button type="submit" className="discord-btn-primary">
                      Save Budget
                    </button>
                  </div>
                  {statusFeedback && (
                    <div
                      className="discord-settings-status-msg"
                      role={statusFeedback.type === 'error' ? 'alert' : 'status'}
                      style={{
                        color:
                          statusFeedback.type === 'error'
                            ? 'var(--discord-status-danger-text)'
                            : undefined,
                      }}
                    >
                      {statusFeedback.text}
                    </div>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'notifications' && (
              <div>
                <h2 className="discord-settings-title">Notifications</h2>
                <div className="discord-settings-card">
                  <label htmlFor="settings-notifications-toggle" className="discord-toggle-row">
                    <div>
                      <div className="discord-settings-label">Overload &amp; Burnout Alerts</div>
                      <div className="discord-settings-sublabel" style={{ marginBottom: 0 }}>
                        Surface immediate warnings when continuous work exceeds sustainable EMA bounds.
                      </div>
                    </div>
                    <input
                      id="settings-notifications-toggle"
                      type="checkbox"
                      className="discord-checkbox"
                      checked={Boolean(notificationsEnabled)}
                      onChange={(e) => handleToggleNotifications(e.target.checked)}
                    />
                  </label>
                  {statusFeedback && (
                    <div
                      className="discord-settings-status-msg"
                      role={statusFeedback.type === 'error' ? 'alert' : 'status'}
                      style={{
                        color:
                          statusFeedback.type === 'error'
                            ? 'var(--discord-status-danger-text)'
                            : undefined,
                      }}
                    >
                      {statusFeedback.text}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="discord-esc-wrap">
          <button
            type="button"
            className="discord-esc-btn"
            onClick={onClose}
            aria-label="Close Settings"
            title="Close Settings (Esc)"
          >
            <X size={18} aria-hidden="true" />
          </button>
          <span className="discord-esc-label">ESC</span>
        </div>
      </div>
    </FocusTrap>
  );
}

export default function DiscordSettingsOverlay(props) {
  if (!props.isOpen) return null;
  return <SettingsDialogContent {...props} />;
}
