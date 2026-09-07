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
  const [activeTab, setActiveTab] = useState('timeline'); // timeline, inbox, ai, health, replan, finance, settings
  const [tasks, setTasks] = useState([]);
  const [burnoutData, setBurnoutData] = useState(null);
  const [settings, setSettings] = useState({});
  const [prioritizationInfo, setPrioritizationInfo] = useState(null);

  // Apple HIG Theme System: 'light' | 'dark'
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('luminia_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light'; // Default to signature Apple clean off-white (#F5F5F7)
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('luminia_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalDefaultStatus, setAddModalDefaultStatus] = useState('scheduled');
  const [activeSubtasksTask, setActiveSubtasksTask] = useState(null);

  // Energy limit
  const [energyLimit, setEnergyLimit] = useState(20);

  // Load initial sovereign state
  const loadTasks = async () => {
    try {
      const res = await fetch('/api/tasks');
      const data = await res.json();
      setTasks(data);
    } catch (e) {
      console.error("Failed to load tasks:", e);
    }
  };

  const loadBurnout = async () => {
    try {
      const res = await fetch('/api/burnout/status');
      const data = await res.json();
      setBurnoutData(data);
    } catch (e) {
      console.error("Failed to load burnout assessment:", e);
    }
  };

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      setSettings(data);
      if (data.daily_energy_limit) {
        setEnergyLimit(parseInt(data.daily_energy_limit));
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

  // Handlers
  const handleToggleComplete = async (task) => {
    const newStatus = task.status === 'completed' ? 'scheduled' : 'completed';
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const updated = await res.json();
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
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
      const created = await res.json();
      setTasks(prev => [...prev, created]);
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
      const updated = await res.json();
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleSubtask = async (taskId, subtaskId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/toggle-subtask?subtask_id=${subtaskId}`, {
        method: 'POST'
      });
      const data = await res.json();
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

  // Calculate daily energy points used
  const scheduledTasks = tasks.filter(t => t.status === 'scheduled');
  const energyUsed = scheduledTasks.reduce((acc, t) => acc + (t.is_restorative ? -(t.energy_points || 1) : (t.energy_points || 2)), 0);
  const inboxTasks = tasks.filter(t => t.status === 'inbox');

  return (
    <div className="app-container">
      {/* Apple Translucent Navigation Bar */}
      <Header 
        theme={theme}
        onToggleTheme={toggleTheme}
        energyData={{ used: Math.max(0, energyUsed), limit: energyLimit }}
        burnoutData={burnoutData}
      />

      {/* Main View Area */}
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

      {/* Persistent Bottom Floating Dock */}
      <Dock 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAddModal={() => handleOpenAddModal('scheduled')}
        inboxCount={inboxTasks.length}
      />

      {/* Apple Sheet Task Creation Modal */}
      <TaskModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleCreateTask}
        defaultStatus={addModalDefaultStatus}
      />

      {/* Apple Sheet Subtasks Modal */}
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
