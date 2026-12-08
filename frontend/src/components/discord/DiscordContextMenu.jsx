import React, { useEffect, useRef } from 'react';

export default function DiscordContextMenu({
  isOpen,
  x = 0,
  y = 0,
  items = [],
  onClose
}) {
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const buttons = menuRef.current?.querySelectorAll('button[role="menuitem"]');
        if (!buttons || buttons.length === 0) return;
        e.preventDefault();
        const activeIdx = Array.from(buttons).indexOf(document.activeElement);
        const nextIdx =
          e.key === 'ArrowDown'
            ? (activeIdx + 1) % buttons.length
            : (activeIdx - 1 + buttons.length) % buttons.length;
        buttons[nextIdx].focus();
      }
    };
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const clampedX = typeof window !== 'undefined' ? Math.min(x, window.innerWidth - 216) : x;
  const clampedY = typeof window !== 'undefined' ? Math.min(y, window.innerHeight - (items.length * 36 + 24)) : y;

  return (
    <div
      ref={menuRef}
      className="discord-context-menu"
      style={{ top: Math.max(8, clampedY), left: Math.max(8, clampedX) }}
      role="menu"
      aria-label="Context Actions"
      onClick={(e) => e.stopPropagation()}
    >
      {items.map((item, idx) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          autoFocus={idx === 0}
          className={`discord-context-item ${item.danger ? 'danger' : ''}`}
          onClick={() => {
            if (item.onClick) item.onClick();
            if (onClose) onClose();
          }}
        >
          <span>{item.label}</span>
          {item.shortcut && (
            <span style={{ fontSize: '11px', opacity: 0.8 }}>{item.shortcut}</span>
          )}
        </button>
      ))}
    </div>
  );
}
