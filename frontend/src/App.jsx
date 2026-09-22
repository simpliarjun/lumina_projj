import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Dock from './components/Dock';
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
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [burnoutData, setBurnoutData] = useState(null);
  const [settings, setSettings] = useState({});
  const [prioritizationInfo, setPrioritizationInfo] = useState(null);

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('luminia_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('luminia_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalDefaultStatus, setAddModalDefaultStatus] = useState('scheduled');
  const [activeSubtasksTask, setActiveSubtasksTask] = useState(null);

  const [energyLimit, setEnergyLimit] = useState(20);
  // SM-02/BUG-02: selected date lifted from TimelineView so InboxView can schedule to the right day
  const [selectedTimelineDate, setSelectedTimelineDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );

  const loadTasks = async () => {
    try {
      const res = await fetch('/api/tasks', { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Failed to load tasks:", e);
      setTasks(prev => (Array.isArray(prev) ? prev : []));
    }
  };

  const loadBurnout = async () => {
    try {
      const res = await fetch('/api/burnout/status', { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === 'object' && !data.detail) {
        setBurnoutData(data);
        if (data.warning_level) {
          document.body.setAttribute('data-capacity-load', data.warning_level);
        }
      }
    } catch (e) {
      console.error("Failed to load capacity load status:", e);
    }
  };

  const triggerBurnoutAssessment = async () => {
    // EH-01: POST /assess writes the new assessment; GET /status is read-only
    try {
      const res = await fetch('/api/burnout/assess', { method: 'POST', credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === 'object' && !data.detail) {
        setBurnoutData(data);
        if (data.warning_level) {
          document.body.setAttribute('data-capacity-load', data.warning_level);
        }
      }
    } catch (e) {
      console.error("Failed to trigger capacity assessment:", e);
    }
  };

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/settings', { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === 'object' && !Array.isArray(data) && !data.detail) {
        setSettings(data);
        if (data.daily_energy_limit) {
          const parsed = parseInt(data.daily_energy_limit);
          if (!isNaN(parsed) && parsed > 0) {
            setEnergyLimit(parsed);
          }
        }
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    }
  };

  useEffect(() => {
    let ws = null;
    let reconnectTimeout = null;

    const connectWebSocket = () => {
      // Use wss:// if hosted securely, ws:// for local
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = process.env.NODE_ENV === 'production' 
        ? `${protocol}//${window.location.host}/api/telemetry/stream` 
        : `ws://localhost:8000/api/telemetry/stream`;
        
      ws = new WebSocket(wsUrl);

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && typeof data === 'object' && !data.detail) {
            setBurnoutData(data);
            if (data.warning_level) {
              document.body.setAttribute('data-capacity-load', data.warning_level);
            }
          }
        } catch (e) {
          console.error("Failed to parse telemetry stream:", e);
        }
      };

      ws.onclose = () => {
        reconnectTimeout = setTimeout(connectWebSocket, 5000);
      };

      ws.onerror = (err) => {
        console.error("Telemetry WebSocket error:", err);
        ws.close();
      };
    };

    connectWebSocket();

    return () => {
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const init = async () => {
      setIsLoading(true);
      await Promise.all([loadTasks(), loadSettings()]);
      await loadBurnout();
      setIsLoading(false);
    };
    init();
  }, [isAuthenticated]);

  const handleToggleComplete = async (task) => {
    const newStatus = task.status === 'completed' ? 'scheduled' : 'completed';
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      if (updated && updated.id) {
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      if (activeSubtasksTask?.id === taskId) {
        setActiveSubtasksTask(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateTask = async (taskData) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = await res.json();
      if (created && created.id) {
        setTasks(prev => [...prev, created]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleScheduleFromInbox = async (taskId, date, time) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'scheduled',
          scheduled_date: date,
          start_time: time
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      if (updated && updated.id) {
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleSubtask = async (taskId, subtaskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/toggle-subtask?subtask_id=${subtaskId}`, {
        method: 'POST'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && Array.isArray(data.subtasks)) {
        setTasks(prev => prev.map(t => {
          if (t.id === taskId) {
            const updated = { ...t, subtasks: data.subtasks };
            if (activeSubtasksTask?.id === taskId) {
              setActiveSubtasksTask(updated);
            }
            return updated;
          }
          return t;
        }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddSubtask = async (taskId, subtaskTitle) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;
    const existing = Array.isArray(targetTask.subtasks) ? targetTask.subtasks : [];
    const newId = existing.length > 0 ? Math.max(...existing.map(s => s.id)) + 1 : 1;
    const updatedSubtasks = [...existing, { id: newId, title: subtaskTitle, completed: false }];

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subtasks: updatedSubtasks })
      });
      // EH-04: guard against non-ok responses before using JSON as task data
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const updated = await res.json();
      if (updated && updated.id) {
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        if (activeSubtasksTask?.id === taskId) {
          setActiveSubtasksTask(updated);
        }
      }
    } catch (e) {
      console.error("Failed to add subtask:", e);
    }
  };

  const handleReplanAction = async (taskId, action, newDate, newTime) => {
    try {
      await fetch('/api/tasks/replan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_id: taskId,
          action: action,
          new_date: newDate,
          new_time: newTime
        })
      });
      await loadTasks();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRunPrioritization = async () => {
    try {
      const res = await fetch('/api/tasks/prioritize-all', { method: 'POST' });
      const data = await res.json();
      setPrioritizationInfo(data);
      await loadTasks();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateSettings = async (newSettings) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: newSettings })
      });
      const data = await res.json();
      setSettings(data);
      if (data.daily_energy_limit) {
        setEnergyLimit(parseInt(data.daily_energy_limit));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenAddModal = (defaultStatus = 'scheduled') => {
    setAddModalDefaultStatus(defaultStatus);
    setIsAddModalOpen(true);
  };

  const scheduledTasks = tasks.filter(t => t.status === 'scheduled');
  const energyUsed = scheduledTasks.reduce((acc, t) => acc + (t.is_restorative ? -(t.energy_points || 1) : (t.energy_points || 2)), 0);
  const inboxTasks = tasks.filter(t => t.status === 'inbox');

  return (
    <div className="app-container">

      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        energyData={{ used: Math.max(0, energyUsed), limit: energyLimit }}
        burnoutData={burnoutData}
      />

      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={
            <TimelineView
              tasks={tasks}
              isLoading={isLoading}
              onToggleComplete={handleToggleComplete}
              onDeleteTask={handleDeleteTask}
              onOpenSubtasks={(t) => setActiveSubtasksTask(t)}
              onPrioritize={handleRunPrioritization}
              prioritizationInfo={prioritizationInfo}
              selectedDate={selectedTimelineDate}
              onSelectDate={setSelectedTimelineDate}
            />
          } />
          
          <Route path="/inbox" element={
            <InboxView
              inboxTasks={inboxTasks}
              isLoading={isLoading}
              onOpenAddModal={handleOpenAddModal}
              onScheduleToTimeline={handleScheduleFromInbox}
              onDeleteTask={handleDeleteTask}
              selectedTimelineDate={selectedTimelineDate}
            />
          } />

          <Route path="/ai" element={
            <AIHubView
              burnoutData={burnoutData}
              isLoading={isLoading}
              onRefreshBurnout={triggerBurnoutAssessment}
              onInjectTasks={loadTasks}
            />
          } />

          <Route path="/health" element={
            <HealthView
              energyLimit={energyLimit}
              isLoading={isLoading}
              setEnergyLimit={setEnergyLimit}
              scheduledEnergyPoints={Math.max(0, energyUsed)}
            />
          } />

          <Route path="/replan" element={
            <ReplanView
              tasks={tasks}
              isLoading={isLoading}
              onReplanAction={handleReplanAction}
            />
          } />

          <Route path="/finance" element={
            <FinanceView isLoading={isLoading} />
          } />

          <Route path="/marketing" element={
            <MarketingView isLoading={isLoading} />
          } />

          <Route path="/social" element={
            <SocialAnalyticsView />
          } />

          <Route path="/studio" element={
            <CreatorStudioView />
          } />

          <Route path="/trends" element={
            <TrendRadarView />
          } />

          <Route path="/brands" element={
            <BrandRadarView />
          } />

          <Route path="/privacy" element={
            <PrivacyVaultView />
          } />

          <Route path="/admin" element={
            <AdminRoute>
              <AdminView />
            </AdminRoute>
          } />

          <Route path="/settings" element={
            <SettingsView
              settings={settings}
              isLoading={isLoading}
              theme={theme}
              onToggleTheme={toggleTheme}
              onUpdateSettings={handleUpdateSettings}
            />
          } />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Dock
        onOpenAddModal={() => handleOpenAddModal('scheduled')}
        inboxCount={inboxTasks.length}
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

      {/* Auth Gatekeeper: Render Cupertino Auth Modal when unauthenticated */}
      {!isAuthenticated && !authLoading && (
        <AuthModal isOpen={true} />
      )}
    </div>
  );
}
