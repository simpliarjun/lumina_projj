import React from 'react';
import { 
  Inbox, 
  Clock, 
  Sparkles, 
  HeartPulse, 
  RotateCw, 
  DollarSign, 
  Settings, 
  Plus 
} from 'lucide-react';

export default function Dock({ activeTab, setActiveTab, onOpenAddModal, inboxCount }) {
  const navItems = [
    { id: 'inbox', label: 'Inbox', icon: Inbox, badge: inboxCount > 0 ? inboxCount : null },
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'ai', label: 'AI Suite', icon: Sparkles },
    { id: 'health', label: 'Health', icon: HeartPulse },
    { id: 'replan', label: 'Replan', icon: RotateCw },
    { id: 'finance', label: 'Finance', icon: DollarSign },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="bottom-dock" aria-label="Main Navigation">
      {navItems.map((item) => {
        const IconComponent = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`dock-item ${isActive ? 'active' : ''}`}
            id={`nav-${item.id}`}
            title={item.label}
          >
            <div style={{ position: 'relative' }}>
              <IconComponent size={18} strokeWidth={isActive ? 2.2 : 1.8} />
              {item.badge && (
                <span style={{
                  position: 'absolute',
                  top: -3,
                  right: -7,
                  background: 'var(--solid-coral)',
                  color: '#fff',
                  borderRadius: '10px',
                  fontSize: '9px',
                  fontWeight: '700',
                  padding: '1px 4px',
                  minWidth: '13px',
                  textAlign: 'center'
                }}>
                  {item.badge}
                </span>
              )}
            </div>
            <span>{item.label}</span>
          </button>
        );
      })}

      {/* Floating Action Button */}
      <button 
        className="dock-fab"
        onClick={onOpenAddModal}
        id="btn-quick-add"
        title="Quick Add"
      >
        <Plus size={20} strokeWidth={2.5} />
      </button>
    </nav>
  );
}
