import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import FocusTrap from 'focus-trap-react';
import { Hash, Volume2, Sparkles, Lock, CheckSquare, CornerDownLeft, Search } from 'lucide-react';
import { ALL_CHANNELS } from './discordConstants';

function renderItemGlyph(iconType, itemType) {
  if (itemType === 'task') return <CheckSquare size={16} aria-hidden="true" />;
  switch (iconType) {
    case 'voice':
      return <Volume2 size={16} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles size={16} aria-hidden="true" />;
    case 'lock':
      return <Lock size={16} aria-hidden="true" />;
    default:
      return <Hash size={16} aria-hidden="true" />;
  }
}

function QuickSwitcherDialog({ onClose, tasks = [], onJump }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = useMemo(() => {
    const channelItems = ALL_CHANNELS.map((ch) => ({
      id: `ch-${ch.id}`,
      title: ch.slug,
      category: ch.guildName,
      path: ch.path,
      icon: ch.icon,
      type: 'channel',
    }));

    const taskItems = (Array.isArray(tasks) ? tasks : []).map((t) => ({
      id: `task-${t.id}`,
      title: t.title,
      category: t.status === 'inbox' ? '#inbox-capture' : '#today-schedule',
      path: t.status === 'inbox' ? '/inbox' : '/',
      icon: 'task',
      type: 'task',
    }));

    const all = [...channelItems, ...taskItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [query, tasks]);

  const activeIndex = items.length > 0 ? Math.min(selectedIndex, items.length - 1) : 0;

  const selectTarget = (target) => {
    if (!target) return;
    if (onJump) onJump(target);
    navigate(target.path);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length > 0) setSelectedIndex((activeIndex + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length > 0) setSelectedIndex((activeIndex - 1 + items.length) % items.length);
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      selectTarget(items[activeIndex]);
    }
  };

  return (
    <FocusTrap
      focusTrapOptions={{
        allowOutsideClick: true,
        escapeDeactivates: true,
        onDeactivate: onClose,
      }}
    >
      <div
        className="discord-quickswitcher-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Quick Switcher"
        onClick={onClose}
      >
      <div
        className="discord-quickswitcher-card"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="discord-quickswitcher-input-wrap">
          <Search size={18} style={{ color: 'var(--discord-text-secondary)' }} aria-hidden="true" />
          <input
            type="text"
            className="discord-quickswitcher-input"
            placeholder="Where would you like to go?"
            aria-label="Jump to channel or task"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            autoFocus
          />
        </div>

        <div className="discord-quickswitcher-list" role="listbox" aria-label="Matching destinations">
          {items.length === 0 ? (
            <div className="discord-quickswitcher-empty">
              No channels or tasks matched &quot;{query}&quot;
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`discord-quickswitcher-item ${isSelected ? 'selected' : ''}`}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => selectTarget(item)}
                >
                  <div className="discord-quickswitcher-label">
                    <span className="discord-quickswitcher-icon">
                      {renderItemGlyph(item.icon, item.type)}
                    </span>
                    <span className="discord-quickswitcher-title">{item.title}</span>
                    <span className="discord-quickswitcher-category">{item.category}</span>
                  </div>
                  {isSelected && (
                    <span className="discord-quickswitcher-enter">
                      <CornerDownLeft size={14} aria-hidden="true" />
                      Jump
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="discord-quickswitcher-footer">
          <span>Arrows to navigate, Enter to jump</span>
          <span>ESC to close</span>
        </div>
      </div>
      </div>
    </FocusTrap>
  );
}

export default function QuickSwitcher({ isOpen, onClose, tasks = [], onJump }) {
  if (!isOpen) return null;
  return <QuickSwitcherDialog onClose={onClose} tasks={tasks} onJump={onJump} />;
}
