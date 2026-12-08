import React from 'react';
import FocusTrap from 'focus-trap-react';
import { X } from 'lucide-react';
import { getDisplayName } from './discordConstants';

export default function UserProfilePopout({ isOpen, onClose, user, member }) {
  if (!isOpen) return null;

  const target = member || user || {};
  const displayName = getDisplayName(target, 'Sovereign Operator');
  const handle = target.email || `${displayName.toLowerCase().replace(/\s+/g, '.')}@lumina.local`;
  const status = target.status || 'online';
  const bio = target.bio || 'Local-first autonomous workspace operator.';
  const roles = target.roles || [
    { name: target.role || 'Operator', color: '#5865F2' },
    { name: 'Sovereign Node', color: '#3BA55D' },
  ];
  const activity = target.activity || 'Focused in #today-schedule';

  return (
    <FocusTrap
      focusTrapOptions={{
        allowOutsideClick: true,
        escapeDeactivates: true,
        onDeactivate: onClose,
      }}
    >
      <div className="discord-popout-backdrop" onClick={onClose}>
        <div
          className="discord-profile-popout"
          role="dialog"
          aria-modal="true"
          aria-label={`${displayName} Profile`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="discord-popout-banner">
            <button
              type="button"
              className="discord-popout-close-btn"
              onClick={onClose}
              aria-label="Close User Profile"
              title="Close Profile"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="discord-popout-avatar-wrap">
            <span className="discord-popout-avatar">{displayName.charAt(0).toUpperCase()}</span>
            <span className={`discord-popout-status status-${status}`} aria-hidden="true" />
          </div>

          <div className="discord-popout-body">
            <h3 className="discord-popout-display-name">
              <span>{displayName}</span>
              {target.isApp && <span className="discord-app-badge">APP</span>}
            </h3>
            <div className="discord-popout-handle">{handle}</div>

            <div className="discord-popout-divider" />

            <div className="discord-popout-section">
              <div className="discord-popout-section-title">About Me</div>
              <p className="discord-popout-bio">{bio}</p>
            </div>

            <div className="discord-popout-section">
              <div className="discord-popout-section-title">Roles</div>
              <div className="discord-popout-roles">
                {roles.map((r) => (
                  <span key={r.name} className="discord-role-pill">
                    <span
                      className="discord-role-dot"
                      style={{ backgroundColor: r.color || '#5865F2' }}
                      aria-hidden="true"
                    />
                    {r.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="discord-popout-section" style={{ marginBottom: 0 }}>
              <div className="discord-popout-section-title">Current Activity</div>
              <div className="discord-popout-activity-box">{activity}</div>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
}
