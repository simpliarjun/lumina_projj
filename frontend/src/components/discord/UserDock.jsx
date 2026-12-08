import React, { useState } from 'react';
import { Eye, EyeOff, Headphones, HeadphoneOff, Settings } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getDisplayName } from './discordConstants';

export default function UserDock({
  user: propUser,
  onOpenProfile,
  onOpenSettings,
  notificationsEnabled = true,
  onToggleNotifications,
}) {
  const { user: authUser } = useAuth();
  const activeUser = propUser || authUser;
  const [focusDnd, setFocusDnd] = useState(false);

  const displayName = getDisplayName(activeUser, 'Sovereign');
  const avatarInitial = displayName.charAt(0).toUpperCase();

  return (
    <div className="discord-user-dock">
      <button
        type="button"
        className="discord-user-trigger"
        onClick={() => onOpenProfile && onOpenProfile(activeUser)}
        aria-label="Open User Profile"
      >
        <div className="discord-user-avatar-wrap">
          <div className="discord-user-avatar">{avatarInitial}</div>
          <div className="discord-dock-status-dot" aria-hidden="true" />
        </div>
        <div className="discord-user-info">
          <span className="discord-user-name">{displayName}</span>
          <span className="discord-user-subtext">{focusDnd ? 'Focus DND' : 'Online'}</span>
        </div>
      </button>

      <div className="discord-user-controls">
        <button
          type="button"
          className="discord-icon-button"
          onClick={() => setFocusDnd((prev) => !prev)}
          aria-pressed={focusDnd}
          aria-label={focusDnd ? 'Exit Focus DND Mode' : 'Enter Focus DND Mode'}
          title={focusDnd ? 'Exit Focus DND' : 'Focus DND Mode'}
          style={{ color: focusDnd ? 'var(--discord-status-warn-text)' : undefined }}
        >
          {focusDnd ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>

        <button
          type="button"
          className="discord-icon-button"
          onClick={() => onToggleNotifications && onToggleNotifications()}
          aria-pressed={!notificationsEnabled}
          aria-label={notificationsEnabled ? 'Mute Audio Alerts' : 'Enable Audio Alerts'}
          title={notificationsEnabled ? 'Audio Alerts On' : 'Audio Alerts Muted'}
          style={{ color: !notificationsEnabled ? 'var(--discord-status-danger-text)' : undefined }}
        >
          {notificationsEnabled ? (
            <Headphones size={18} aria-hidden="true" />
          ) : (
            <HeadphoneOff size={18} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className="discord-icon-button"
          onClick={() => onOpenSettings && onOpenSettings()}
          aria-label="User Settings"
          title="User Settings"
        >
          <Settings size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
