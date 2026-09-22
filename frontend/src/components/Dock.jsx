import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Inbox,
  Clock,
  Sparkles,
  HeartPulse,
  RotateCw,
  DollarSign,
  Target,
  BarChart3,
  Shield,
  UserCog,
  Settings,
  Plus,
  LogOut,
  Video,
  Flame,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Dock({ onOpenAddModal, inboxCount }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();

  // Ensure the base path maps to timeline, otherwise use the path name
  const activeTab = location.pathname === '/' ? 'timeline' : location.pathname.substring(1);

  const navItems = [
    { id: 'inbox', label: 'Inbox', icon: Inbox, badge: inboxCount > 0 ? inboxCount : null },
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'studio', label: 'Studio', icon: Video },
    { id: 'trends', label: 'Radar', icon: Flame },
    { id: 'brands', label: 'Brands', icon: Briefcase },
    { id: 'ai', label: 'AI Suite', icon: Sparkles },
    { id: 'health', label: 'Health', icon: HeartPulse },
    { id: 'replan', label: 'Replan', icon: RotateCw },
    { id: 'finance', label: 'Finance', icon: DollarSign },
    { id: 'marketing', label: 'Marketing', icon: Target },
    { id: 'social', label: 'Social', icon: BarChart3 },
    { id: 'privacy', label: 'Privacy', icon: Shield },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: 'Admin', icon: UserCog });
  }

  navItems.push({ id: 'settings', label: 'Settings', icon: Settings });

  return (
    <nav className="bottom-dock" aria-label="Main Navigation">
      {navItems.map((item) => {
        const IconComponent = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => navigate(item.id === 'timeline' ? '/' : `/${item.id}`)}
            className={`dock-item ${isActive ? 'active' : ''}`}
            id={`nav-${item.id}`}
            title={item.label}
          >
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <IconComponent size={18} strokeWidth={isActive ? 2.2 : 1.75} />
              {item.badge && (
                <span style={{
                  position: 'absolute',
                  top: -4,
                  right: -8,
                  backgroundColor: 'var(--apple-red)',
                  color: '#FFFFFF',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 'var(--text-micro)',
                  fontWeight: '700',
                  padding: '1px 4px',
                  minWidth: '14px',
                  textAlign: 'center',
                  boxShadow: 'var(--shadow-subtle)'
                }}>
                  {item.badge}
                </span>
              )}
            </div>
            <span>{item.label}</span>
          </button>
        );
      })}

      <div className="dock-divider" aria-hidden="true" />

      <button
        className="dock-fab"
        onClick={onOpenAddModal}
        id="btn-quick-add"
        title="Create New Task or Thought"
        aria-label="New Task"
      >
        <Plus size={20} strokeWidth={2.5} />
      </button>

      {user && (
        <button
          className="dock-item"
          onClick={logout}
          title={`Sign out (${user.email})`}
          aria-label="Sign out"
          style={{ opacity: 0.7 }}
        >
          <LogOut size={16} />
          <span>Exit</span>
        </button>
      )}
    </nav>
  );
}

