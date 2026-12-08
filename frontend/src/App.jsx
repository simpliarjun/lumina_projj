import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import GuildRail from './components/discord/GuildRail';
import ChannelSidebar from './components/discord/ChannelSidebar';
import ChannelHeader from './components/discord/ChannelHeader';
import MemberPanel from './components/discord/MemberPanel';
import UserProfilePopout from './components/discord/UserProfilePopout';
import QuickSwitcher from './components/discord/QuickSwitcher';
import DiscordSettingsOverlay from './components/discord/DiscordSettingsOverlay';
import DiscordComposer from './components/discord/DiscordComposer';
import DiscordContextMenu from './components/discord/DiscordContextMenu';
import {
  GUILD_CHANNELS,
  ALL_CHANNELS,
  resolveChannelFromLocation,
  getDisplayName,
  getLocalDateISO,
} from './components/discord/discordConstants';

import TimelineView from './views/TimelineView';
import InboxView from './views/InboxView';
import AIHubView from './views/AIHubView';
import HealthView from './views/HealthView';
import ReplanView from './views/ReplanView';
import FinanceView from './views/FinanceView';
import SettingsView from './views/SettingsView';
import MarketingView from './views/MarketingView';
import SocialAnalyticsView from './views/SocialAnalyticsView';
import PrivacyVaultView from './views/PrivacyVaultView';
import AdminView from './views/AdminView';
import CreatorStudioView from './views/CreatorStudioView';
import TrendRadarView from './views/TrendRadarView';
import BrandRadarView from './views/BrandRadarView';

import TaskModal from './components/TaskModal';
import SubtasksModal from './components/SubtasksModal';
import AuthModal from './components/AuthModal';
import AdminRoute from './components/AdminRoute';
import { useAuth } from './contexts/AuthContext';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [burnoutData, setBurnoutData] = useState(null);
  const [settings, setSettings] = useState({});
  const [prioritizationInfo, setPrioritizationInfo] = useState(null);
  const [energyLimit, setEnergyLimit] = useState(20);
  const [selectedTimelineDate, setSelectedTimelineDate] = useState(
    () => getLocalDateISO()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [errorToast, setErrorToast] = useState('');

  // Overlays & Responsive Drawers state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalDefaultStatus, setAddModalDefaultStatus] = useState('scheduled');
  const [activeSubtasksTask, setActiveSubtasksTask] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isQuickSwitcherOpen, setIsQuickSwitcherOpen] = useState(false);
  const [isMemberPanelOpen, setIsMemberPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 960 : true
  );
  const [activeProfileMember, setActiveProfileMember] = useState(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState(null);

  const notifyError = (message) => {
    setErrorToast(message);
    window.setTimeout(() => {
      setErrorToast((prev) => (prev === message ? '' : prev));
    }, 4500);
  };

  // Derive Guild and Channel cleanly from URL without extra effect state synchronization
  const activeChannelMeta =
    location.pathname === '/settings'
      ? {
          id: 'user-settings',
          slug: 'user-settings',
          path: '/settings',
          guildId: 'lumina',
          topic: 'Sovereign OS Preferences & Configuration',
          icon: 'hash',
        }
      : resolveChannelFromLocation(location.pathname, location.search);
  const activeGuild = activeChannelMeta.guildId;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.body.classList.add('discord-theme-ash-dark');
  }, []);

  const loadTasks = async () => {
    try {
      const res = await fetch('/api/tasks', { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to load tasks:', e);
      notifyError('Failed to sync tasks from server.');
      setTasks((prev) => (Array.isArray(prev) ? prev : []));
    }
  };

  const loadBurnout = async () => {
    try {
      const res = await fetch('/api/burnout/status', { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === 'object' && !data.detail) {
        setBurnoutData(data);
      }
    } catch (e) {
      console.error('Failed to load capacity load status:', e);
    }
  };

  const triggerBurnoutAssessment = async () => {
    try {
      const res = await fetch('/api/burnout/assess', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === 'object' && !data.detail) {
        setBurnoutData(data);
      }
    } catch (e) {
      console.error('Failed to trigger capacity assessment:', e);
      notifyError('Unable to evaluate capacity load.');
    }
  };

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/settings', { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === 'object' && !Array.isArray(data) && !data.detail) {
        setSettings(data);
        const parsed = parseInt(data.daily_energy_limit || data.daily_energy_budget, 10);
        if (!Number.isNaN(parsed) && parsed > 0) {
          setEnergyLimit(parsed);
        }
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    Promise.all([loadTasks(), loadSettings(), loadBurnout()]).finally(() => {
      if (!cancelled) setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const handleToggleComplete = async (task) => {
    const target = typeof task === 'object' ? task : tasks.find((t) => t.id === task);
    if (!target) return;
    const newStatus = target.status === 'completed' ? 'scheduled' : 'completed';
    try {
      const res = await fetch(`/api/tasks/${target.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      if (updated && updated.id) {
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      }
    } catch (e) {
      console.error(e);
      notifyError('Could not update task status.');
    }
  };

  const handleEditTask = async (taskId, newTitle) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      if (updated && updated.id) {
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      }
    } catch (e) {
      console.error(e);
      notifyError('Failed to save edited task title.');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (activeSubtasksTask?.id === taskId) {
        setActiveSubtasksTask(null);
      }
    } catch (e) {
      console.error(e);
      notifyError('Failed to delete task.');
    }
  };

  const handleCreateTask = async (taskData) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = await res.json();
      if (created && created.id) {
        setTasks((prev) => [...prev, created]);
      }
    } catch (e) {
      console.error(e);
      notifyError('Failed to create task.');
    }
  };

  const handleScheduleFromInbox = async (taskId, date, time) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'scheduled',
          scheduled_date: date,
          start_time: time,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      if (updated && updated.id) {
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      }
    } catch (e) {
      console.error(e);
      notifyError('Could not schedule task from inbox.');
    }
  };

  const handleToggleSubtask = async (taskId, subtaskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/toggle-subtask?subtask_id=${subtaskId}`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && Array.isArray(data.subtasks)) {
        setTasks((prev) =>
          prev.map((t) => {
            if (t.id === taskId) {
              const updated = { ...t, subtasks: data.subtasks };
              if (activeSubtasksTask?.id === taskId) {
                setActiveSubtasksTask(updated);
              }
              return updated;
            }
            return t;
          })
        );
      }
    } catch (e) {
      console.error(e);
      notifyError('Failed to toggle subtask.');
    }
  };

  const handleAddSubtask = async (taskId, subtaskTitle) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    if (!targetTask) return;
    const existing = Array.isArray(targetTask.subtasks) ? targetTask.subtasks : [];
    const newId = existing.length > 0 ? Math.max(...existing.map((s) => s.id)) + 1 : 1;
    const updatedSubtasks = [...existing, { id: newId, title: subtaskTitle, completed: false }];

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subtasks: updatedSubtasks }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      if (updated && updated.id) {
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        if (activeSubtasksTask?.id === taskId) {
          setActiveSubtasksTask(updated);
        }
      }
    } catch (e) {
      console.error('Failed to add subtask:', e);
      notifyError('Failed to add subtask.');
    }
  };

  const handleReplanAction = async (taskId, action, newDate, newTime) => {
    try {
      const res = await fetch('/api/tasks/replan', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_id: taskId,
          action,
          new_date: newDate,
          new_time: newTime,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadTasks();
    } catch (e) {
      console.error(e);
      notifyError('Replan action failed.');
    }
  };

  const handleRunPrioritization = async () => {
    try {
      const res = await fetch('/api/tasks/prioritize-all', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setPrioritizationInfo(data);
      await loadTasks();
    } catch (e) {
      console.error(e);
      notifyError('CPL prioritization failed.');
    }
  };

  const handleUpdateSettings = async (newSettings) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: newSettings }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setSettings(data);
      const parsed = parseInt(data.daily_energy_limit || data.daily_energy_budget, 10);
      if (!Number.isNaN(parsed) && parsed > 0) {
        setEnergyLimit(parsed);
      }
      return true;
    } catch (e) {
      console.error(e);
      notifyError('Failed to update settings.');
      return false;
    }
  };

  const handleComposerSend = async (text) => {
    if (!text.trim()) return;
    const isInbox = location.pathname === '/inbox';
    const newTask = {
      title: text.trim(),
      status: isInbox ? 'inbox' : 'scheduled',
      scheduled_date: isInbox ? null : selectedTimelineDate,
      start_time: isInbox ? null : '12:00',
      duration_minutes: 30,
      energy_points: 2,
      category: isInbox ? 'Thought' : 'Focus',
      icon: 'target',
    };
    await handleCreateTask(newTask);
  };

  const handleContextMenuChannel = (e, ch) => {
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        {
          id: 'open-channel',
          label: `Open #${ch.slug}`,
          onClick: () => {
            setSearchQuery('');
            navigate(ch.path);
          },
        },
        {
          id: 'new-task-channel',
          label: 'New Task Here',
          onClick: () => {
            setAddModalDefaultStatus(ch.id === 'inbox-capture' ? 'inbox' : 'scheduled');
            setIsAddModalOpen(true);
          },
        },
        {
          id: 'run-cpl',
          label: 'Run CPL Prioritize',
          onClick: handleRunPrioritization,
        },
      ],
    });
  };

  const handleContextMenuTask = (e, task) => {
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        {
          id: 'toggle-task',
          label: task.status === 'completed' ? 'Reopen Task' : 'Mark Completed',
          onClick: () => handleToggleComplete(task),
        },
        {
          id: 'open-subtasks',
          label: 'Manage Subtasks',
          onClick: () => setActiveSubtasksTask(task),
        },
        {
          id: 'delete-task',
          label: 'Delete Task',
          danger: true,
          onClick: () => handleDeleteTask(task.id),
        },
      ],
    });
  };

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickSwitcherOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        setIsMemberPanelOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        const isSearchRoute = location.pathname === '/' || location.pathname === '/inbox';
        const isVisible = typeof window !== 'undefined' && window.innerWidth > 600;
        if (isSearchRoute && isVisible) {
          const searchInput = document.querySelector('.discord-search-input');
          if (searchInput) {
            e.preventDefault();
            searchInput.focus();
          }
        }
      } else if (e.key === 'Escape') {
        if (contextMenu) setContextMenu(null);
        else if (isQuickSwitcherOpen) setIsQuickSwitcherOpen(false);
        else if (activeProfileMember) setActiveProfileMember(null);
        else if (isSettingsOpen) setIsSettingsOpen(false);
        else if (activeSubtasksTask) setActiveSubtasksTask(null);
        else if (isAddModalOpen) setIsAddModalOpen(false);
        else if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
      } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const currentIdx = ALL_CHANNELS.findIndex((c) => c.id === activeChannelMeta.id);
        const baseIdx = currentIdx === -1 ? 0 : currentIdx;
        const nextIdx =
          e.key === 'ArrowDown'
            ? (baseIdx + 1) % ALL_CHANNELS.length
            : (baseIdx - 1 + ALL_CHANNELS.length) % ALL_CHANNELS.length;
        setSearchQuery('');
        navigate(ALL_CHANNELS[nextIdx].path);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    contextMenu,
    isQuickSwitcherOpen,
    activeProfileMember,
    isSettingsOpen,
    activeSubtasksTask,
    isAddModalOpen,
    isMobileSidebarOpen,
    activeChannelMeta.id,
    location.pathname,
    navigate,
  ]);

  const handleSelectGuild = (guildId) => {
    const targetGuild = GUILD_CHANNELS[guildId];
    if (targetGuild?.categories[0]?.channels[0]) {
      setSearchQuery('');
      setIsMobileSidebarOpen(false);
      navigate(targetGuild.categories[0].channels[0].path);
    }
  };

  const handleSelectChannel = (channel) => {
    setSearchQuery('');
    setIsMobileSidebarOpen(false);
    navigate(channel.path);
  };

  if (authLoading) {
    return (
      <div className="discord-boot-splash" role="status" aria-live="polite">
        Loading Lumina Sovereign OS...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <main className="discord-boot-splash" aria-hidden="true" />
        <AuthModal isOpen={true} />
      </>
    );
  }

  const inboxTasks = tasks.filter((t) => t.status === 'inbox');
  const notificationsEnabled =
    settings?.notifications_enabled !== 'false' && settings?.notifications_enabled !== false;

  return (
    <>
      <div className="discord-app-shell">
        <GuildRail
          activeGuild={activeGuild}
          onSelectGuild={handleSelectGuild}
          unreadInboxCount={inboxTasks.length}
          onOpenNewTask={() => {
            setAddModalDefaultStatus(location.pathname === '/inbox' ? 'inbox' : 'scheduled');
            setIsAddModalOpen(true);
          }}
          onExploreTrends={() => {
            setSearchQuery('');
            navigate('/trends');
          }}
        />

        <ChannelSidebar
          activeGuild={activeGuild}
          activeChannel={activeChannelMeta}
          onSelectChannel={handleSelectChannel}
          onContextMenuChannel={handleContextMenuChannel}
          inboxCount={inboxTasks.length}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenProfile={() =>
            setActiveProfileMember({
              name: getDisplayName(user, 'Sovereign Owner'),
              email: user?.email,
              status: 'online',
              isOwner: user?.role === 'admin',
              role: user?.role || 'user',
              bio:
                user?.role === 'admin'
                  ? 'Root Administrator | Sovereign OS local coordinator.'
                  : 'Sovereign Operator | Workspace member.',
            })
          }
          notificationsEnabled={notificationsEnabled}
          onToggleNotifications={() =>
            handleUpdateSettings({ notifications_enabled: String(!notificationsEnabled) })
          }
          isOpen={isMobileSidebarOpen}
        />

        {isMobileSidebarOpen && (
          <div
            className="discord-drawer-backdrop"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <div className="discord-main-canvas">
          <ChannelHeader
            channel={activeChannelMeta}
            isMembersOpen={isMemberPanelOpen}
            onToggleMembers={() => setIsMemberPanelOpen((prev) => !prev)}
            onOpenMobileMenu={() => setIsMobileSidebarOpen((prev) => !prev)}
            onOpenInbox={() => {
              setSearchQuery('');
              navigate('/inbox');
            }}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />

          <div className="discord-content-body">
            <main className="discord-feed-scroll">
              <Routes>
                <Route
                  path="/"
                  element={
                    <TimelineView
                      tasks={tasks}
                      isLoading={isLoading}
                      searchQuery={searchQuery}
                      onToggleComplete={handleToggleComplete}
                      onEditTask={handleEditTask}
                      onDeleteTask={handleDeleteTask}
                      onOpenSubtasks={(t) => setActiveSubtasksTask(t)}
                      onOpenAddModal={() => {
                        setAddModalDefaultStatus('scheduled');
                        setIsAddModalOpen(true);
                      }}
                      onContextMenuTask={handleContextMenuTask}
                      onPrioritize={handleRunPrioritization}
                      prioritizationInfo={prioritizationInfo}
                      selectedDate={selectedTimelineDate}
                      onSelectDate={setSelectedTimelineDate}
                      authorName={getDisplayName(user, 'Sovereign')}
                    />
                  }
                />

                <Route
                  path="/inbox"
                  element={
                    <InboxView
                      inboxTasks={inboxTasks}
                      isLoading={isLoading}
                      searchQuery={searchQuery}
                      onOpenAddModal={() => {
                        setAddModalDefaultStatus('inbox');
                        setIsAddModalOpen(true);
                      }}
                      onToggleComplete={handleToggleComplete}
                      onEditTask={handleEditTask}
                      onScheduleToTimeline={handleScheduleFromInbox}
                      onDeleteTask={handleDeleteTask}
                      onContextMenuTask={handleContextMenuTask}
                      selectedTimelineDate={selectedTimelineDate}
                      authorName={getDisplayName(user, 'Sovereign')}
                    />
                  }
                />

                <Route
                  path="/ai"
                  element={
                    <AIHubView
                      burnoutData={burnoutData}
                      isLoading={isLoading}
                      onRefreshBurnout={triggerBurnoutAssessment}
                      onInjectTasks={loadTasks}
                    />
                  }
                />

                <Route
                  path="/ergonomics"
                  element={
                    <HealthView
                      energyLimit={energyLimit}
                      isLoading={isLoading}
                      setEnergyLimit={setEnergyLimit}
                      scheduledEnergyPoints={tasks
                        .filter((t) => t.status === 'scheduled')
                        .reduce((acc, t) => acc + (t.energy_points || 2), 0)}
                    />
                  }
                />

                <Route
                  path="/health"
                  element={
                    <HealthView
                      energyLimit={energyLimit}
                      isLoading={isLoading}
                      setEnergyLimit={setEnergyLimit}
                      scheduledEnergyPoints={tasks
                        .filter((t) => t.status === 'scheduled')
                        .reduce((acc, t) => acc + (t.energy_points || 2), 0)}
                    />
                  }
                />

                <Route
                  path="/replan"
                  element={
                    <ReplanView
                      tasks={tasks}
                      isLoading={isLoading}
                      onReplanAction={handleReplanAction}
                    />
                  }
                />

                <Route path="/finance" element={<FinanceView isLoading={isLoading} />} />
                <Route path="/marketing" element={<MarketingView isLoading={isLoading} />} />
                <Route path="/social" element={<SocialAnalyticsView />} />
                <Route path="/studio" element={<CreatorStudioView />} />
                <Route path="/trends" element={<TrendRadarView />} />
                <Route path="/brands" element={<BrandRadarView />} />
                <Route path="/privacy" element={<PrivacyVaultView />} />

                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminView />
                    </AdminRoute>
                  }
                />

                <Route
                  path="/settings"
                  element={
                    <SettingsView
                      settings={settings}
                      isLoading={isLoading}
                      onUpdateSettings={handleUpdateSettings}
                    />
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>

              {(location.pathname === '/' || location.pathname === '/inbox') && (
                <DiscordComposer
                  channelSlug={activeChannelMeta.slug}
                  onSubmit={handleComposerSend}
                  onOpenModal={() => {
                    setAddModalDefaultStatus(
                      location.pathname === '/inbox' ? 'inbox' : 'scheduled'
                    );
                    setIsAddModalOpen(true);
                  }}
                  onPrioritize={
                    location.pathname === '/' ? handleRunPrioritization : undefined
                  }
                />
              )}
            </main>

            <MemberPanel
              isOpen={isMemberPanelOpen}
              activeChannel={activeChannelMeta}
              burnoutScore={Math.round(
                burnoutData?.burnout_score ??
                  (burnoutData?.risk_score != null ? burnoutData.risk_score * 100 : 0)
              )}
              tasks={tasks}
              onSelectMember={(m) => setActiveProfileMember(m)}
            />
          </div>
        </div>
      </div>

      {/* Overlays mounted cleanly outside overflow-hidden app shell */}
      <QuickSwitcher
        isOpen={isQuickSwitcherOpen}
        onClose={() => setIsQuickSwitcherOpen(false)}
        tasks={tasks}
        onJump={() => setSearchQuery('')}
      />

      <DiscordSettingsOverlay
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        user={user}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onLogout={logout}
      />

      <UserProfilePopout
        isOpen={Boolean(activeProfileMember)}
        user={user}
        member={activeProfileMember}
        onClose={() => setActiveProfileMember(null)}
      />

      <TaskModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleCreateTask}
        defaultStatus={addModalDefaultStatus}
        defaultDate={addModalDefaultStatus === 'scheduled' ? selectedTimelineDate : null}
        burnoutData={burnoutData}
      />

      <SubtasksModal
        isOpen={Boolean(activeSubtasksTask)}
        onClose={() => setActiveSubtasksTask(null)}
        task={activeSubtasksTask}
        onToggleSubtask={handleToggleSubtask}
        onAddSubtask={handleAddSubtask}
      />

      <DiscordContextMenu
        isOpen={Boolean(contextMenu)}
        x={contextMenu?.x || 0}
        y={contextMenu?.y || 0}
        items={contextMenu?.items || []}
        onClose={() => setContextMenu(null)}
      />

      {errorToast && (
        <div className="discord-error-toast" role="alert" aria-live="polite">
          <span>{errorToast}</span>
        </div>
      )}
    </>
  );
}
