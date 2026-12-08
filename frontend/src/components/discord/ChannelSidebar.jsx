import React, { useState } from 'react';
import { ChevronDown, Hash, Volume2, Sparkles, Lock } from 'lucide-react';
import UserDock from './UserDock';
import { GUILD_CHANNELS } from './discordConstants';

export { GUILD_CHANNELS };

function renderChannelGlyph(iconType) {
  switch (iconType) {
    case 'voice':
      return <Volume2 size={16} className="discord-channel-hash" aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles size={16} className="discord-channel-hash" aria-hidden="true" />;
    case 'lock':
      return <Lock size={15} className="discord-channel-hash" aria-hidden="true" />;
    default:
      return <Hash size={17} className="discord-channel-hash" aria-hidden="true" />;
  }
}

export default function ChannelSidebar({
  activeGuild = 'lumina',
  activeChannel,
  onSelectChannel,
  onContextMenuChannel,
  inboxCount = 0,
  onOpenSettings,
  onOpenProfile,
  notificationsEnabled = true,
  onToggleNotifications,
  isOpen = false,
}) {
  const [collapsedCategories, setCollapsedCategories] = useState({});
  const guildConfig = GUILD_CHANNELS[activeGuild] || GUILD_CHANNELS.lumina;
  const activeChannelId = typeof activeChannel === 'string' ? activeChannel : activeChannel?.id;

  const toggleCategory = (catId) => {
    setCollapsedCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  return (
    <aside
      className={`discord-sidebar ${isOpen ? 'open' : ''}`}
      aria-label="Channel Sidebar"
    >
      <div className="discord-server-header">
        <span>{guildConfig.serverTitle}</span>
      </div>

      <nav className="discord-sidebar-channels" aria-label={`${guildConfig.serverTitle} Channels`}>
        {guildConfig.categories.map((cat) => {
          const isCollapsed = Boolean(collapsedCategories[cat.id]);
          return (
            <div key={cat.id}>
              <button
                type="button"
                className="discord-category-header"
                aria-expanded={!isCollapsed}
                onClick={() => toggleCategory(cat.id)}
              >
                <ChevronDown
                  size={12}
                  className={`discord-category-chevron ${isCollapsed ? 'collapsed' : ''}`}
                  aria-hidden="true"
                />
                <span>{cat.name}</span>
              </button>

              {!isCollapsed &&
                cat.channels.map((ch) => {
                  const isActive = activeChannelId === ch.id || activeChannelId === ch.slug;
                  const showBadge = ch.id === 'inbox-capture' && inboxCount > 0;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className={`discord-channel-row ${isActive ? 'active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => onSelectChannel && onSelectChannel(ch)}
                      onContextMenu={(e) => {
                        if (onContextMenuChannel) {
                          e.preventDefault();
                          onContextMenuChannel(e, ch);
                        }
                      }}
                    >
                      <span className="discord-channel-left">
                        {renderChannelGlyph(ch.icon)}
                        <span>{ch.slug}</span>
                      </span>
                      {showBadge && (
                        <span className="discord-channel-badge" aria-label={`${inboxCount} pending`}>
                          {inboxCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          );
        })}
      </nav>

      <UserDock
        onOpenSettings={onOpenSettings}
        onOpenProfile={onOpenProfile}
        notificationsEnabled={notificationsEnabled}
        onToggleNotifications={onToggleNotifications}
      />
    </aside>
  );
}
