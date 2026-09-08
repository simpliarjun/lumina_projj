import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Dock from './components/Dock';
import TimelineView from './views/TimelineView';
import InboxView from './views/InboxView';
import AIHubView from './views/AIHubView';
import HealthView from './views/HealthView';
import ReplanView from './views/ReplanView';
import FinanceView from './views/FinanceView';
import SettingsView from './views/SettingsView';
import TaskModal from './components/TaskModal';
import SubtasksModal from './components/SubtasksModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('timeline');
  const [tasks, setTasks] = useState([]);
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

  const loadTasks = async () => {
    try {
      const res = await fetch('/api/tasks');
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
      const res = await fetch('/api/burnout/status');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === 'object' && !data.detail) {
        setBurnoutData(data);
      }
    } catch (e) {
      console.error("Failed to load burnout assessment:", e);
    }
  };

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/settings');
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
    const init = async () => {
      await Promise.all([loadTasks(), loadBurnout(), loadSettings()]);
    };
    init();
  }, []);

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
      const updated = await res.json();
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      if (activeSubtasksTask?.id === taskId) {
        setActiveSubtasksTask(updated);
      }
    } catch (e) {
      console.error(e);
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
        {activeTab === 'timeline' && (
          <TimelineView
            tasks={tasks}
            onToggleComplete={handleToggleComplete}
            onDeleteTask={handleDeleteTask}
            onOpenSubtasks={(t) => setActiveSubtasksTask(t)}
            onPrioritize={handleRunPrioritization}
            prioritizationInfo={prioritizationInfo}
          />
        )}

        {activeTab === 'inbox' && (
          <InboxView
            inboxTasks={inboxTasks}
            onOpenAddModal={handleOpenAddModal}
            onScheduleToTimeline={handleScheduleFromInbox}
            onDeleteTask={handleDeleteTask}
          />
        )}

        {activeTab === 'ai' && (
          <AIHubView
            burnoutData={burnoutData}
            onRefreshBurnout={loadBurnout}
            onInjectTasks={loadTasks}
          />
        )}

        {activeTab === 'health' && (
          <HealthView
            energyLimit={energyLimit}
            setEnergyLimit={setEnergyLimit}
            scheduledEnergyPoints={Math.max(0, energyUsed)}
          />
        )}

        {activeTab === 'replan' && (
          <ReplanView
            tasks={tasks}
            onReplanAction={handleReplanAction}
          />
        )}

        {activeTab === 'finance' && (
          <FinanceView />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            theme={theme}
            onToggleTheme={toggleTheme}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
      </main>

      <Dock
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAddModal={() => handleOpenAddModal('scheduled')}
        inboxCount={inboxTasks.length}
      />

      <TaskModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleCreateTask}
        defaultStatus={addModalDefaultStatus}
      />

      <SubtasksModal
        isOpen={Boolean(activeSubtasksTask)}
        onClose={() => setActiveSubtasksTask(null)}
        task={activeSubtasksTask}
        onToggleSubtask={handleToggleSubtask}
        onAddSubtask={handleAddSubtask}
      />
    </div>
  );
}
