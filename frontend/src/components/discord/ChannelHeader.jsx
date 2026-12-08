import React from 'react';
import { Hash, Volume2, Sparkles, Lock, Users, Inbox, Search, Menu } from 'lucide-react';

function renderHeaderGlyph(iconType) {
  switch (iconType) {
    case 'voice':
      return <Volume2 size={20} style={{ color: 'var(--discord-text-muted)', flexShrink: 0 }} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles size={20} style={{ color: 'var(--discord-text-muted)', flexShrink: 0 }} aria-hidden="true" />;
    case 'lock':
      return <Lock size={19} style={{ color: 'var(--discord-text-muted)', flexShrink: 0 }} aria-hidden="true" />;
    default:
      return <Hash size={20} style={{ color: 'var(--discord-text-muted)', flexShrink: 0 }} aria-hidden="true" />;
  }
}

export default function ChannelHeader({
  channel,
  isMembersOpen = true,
  onToggleMembers,
  onOpenMobileMenu,
  onOpenInbox,
  searchQuery = '',
  onSearchChange,
}) {
  const slug = typeof channel === 'string' ? channel : channel?.slug || 'today-schedule';
  const topic = typeof channel === 'object' ? channel?.topic || '' : '';

  return (
    <header className="discord-channel-header">
      <div className="discord-channel-header-left">
        <button
          type="button"
          id="btn-mobile-sidebar"
          className="discord-icon-button discord-mobile-menu-btn"
          onClick={() => onOpenMobileMenu && onOpenMobileMenu()}
          aria-label="Open Channels Sidebar"
          title="Open Channels"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        <div className="discord-header-title">
          {renderHeaderGlyph(channel?.icon)}
          <span>{slug}</span>
        </div>

        {topic && (
          <>
            <div className="discord-header-divider" aria-hidden="true" />
            <span className="discord-header-topic" title={topic}>
              {topic}
            </span>
          </>
        )}
      </div>

      <div className="discord-channel-header-right">
        <button
          type="button"
          className="discord-icon-button"
          onClick={() => onToggleMembers && onToggleMembers()}
          aria-label={isMembersOpen ? 'Hide Member List' : 'Show Member List'}
          aria-pressed={isMembersOpen}
          title={isMembersOpen ? 'Hide Member List (Ctrl+U)' : 'Show Member List (Ctrl+U)'}
          style={{ color: isMembersOpen ? 'var(--discord-header-primary)' : undefined }}
        >
          <Users size={20} aria-hidden="true" />
        </button>

        <div className="discord-search-box">
          <input
            type="search"
            className="discord-search-input"
            placeholder="Search channel"
            value={searchQuery}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            aria-label="Search current channel"
          />
          <Search
            size={14}
            style={{ color: 'var(--discord-text-secondary)', flexShrink: 0 }}
            aria-hidden="true"
          />
        </div>

        <button
          type="button"
          className="discord-icon-button"
          onClick={() => onOpenInbox && onOpenInbox()}
          aria-label="Open Inbox"
          title="Inbox"
        >
          <Inbox size={20} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
