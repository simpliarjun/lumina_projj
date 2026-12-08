import React from 'react';
import { Zap, Sparkles, Video, Shield, Plus, Compass } from 'lucide-react';
import { GUILDS } from './discordConstants';

export { GUILDS };

function renderGuildIcon(iconType) {
  switch (iconType) {
    case 'bolt':
      return <Zap size={22} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles size={22} aria-hidden="true" />;
    case 'video':
      return <Video size={22} aria-hidden="true" />;
    case 'shield':
      return <Shield size={22} aria-hidden="true" />;
    default:
      return <Zap size={22} aria-hidden="true" />;
  }
}

export default function GuildRail({
  activeGuild = 'lumina',
  onSelectGuild,
  unreadInboxCount = 0,
  onOpenNewTask,
  onExploreTrends,
}) {
  return (
    <nav className="discord-guild-rail" aria-label="Workspace Servers">
      {GUILDS.map((guild) => {
        const isActive = activeGuild === guild.id;
        const hasUnread = guild.id === 'lumina' && unreadInboxCount > 0;
        const badgeText = unreadInboxCount > 99 ? '99+' : String(unreadInboxCount);

        return (
          <div
            key={guild.id}
            className={`discord-guild-item-wrap ${isActive ? 'active' : ''} ${hasUnread && !isActive ? 'unread' : ''}`}
          >
            <div className="discord-guild-pill" aria-hidden="true" />
            <button
              type="button"
              className="discord-guild-icon"
              title={guild.name}
              aria-label={guild.name}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onSelectGuild && onSelectGuild(guild.id)}
            >
              {renderGuildIcon(guild.iconType)}
              {hasUnread && (
                <span
                  className="discord-mention-badge"
                  aria-label={`${unreadInboxCount} unread inbox tasks`}
                >
                  {badgeText}
                </span>
              )}
            </button>
          </div>
        );
      })}

      <div className="discord-rail-separator" role="separator" aria-hidden="true" />

      <div className="discord-guild-item-wrap">
        <div className="discord-guild-pill" aria-hidden="true" />
        <button
          type="button"
          className="discord-guild-icon discord-guild-action-icon"
          title="Create New Task"
          aria-label="Create New Task"
          onClick={() => onOpenNewTask && onOpenNewTask()}
        >
          <Plus size={22} aria-hidden="true" />
        </button>
      </div>

      <div className="discord-guild-item-wrap">
        <div className="discord-guild-pill" aria-hidden="true" />
        <button
          type="button"
          className="discord-guild-icon discord-guild-action-icon"
          title="Explore Trend Radar"
          aria-label="Explore Trend Radar"
          onClick={() => onExploreTrends && onExploreTrends()}
        >
          <Compass size={22} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
