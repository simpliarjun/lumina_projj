import React, { useState } from 'react';
import { 
  Sun, 
  CheckCircle2, 
  PlusCircle, 
  Inbox, 
  Settings, 
  Code, 
  Coffee, 
  Moon, 
  FileText, 
  Shield, 
  Zap, 
  Check, 
  Trash2,
  ListTodo
} from 'lucide-react';

const ICON_MAP = {
  'sun': Sun,
  'check-circle': CheckCircle2,
  'plus-circle': PlusCircle,
  'inbox': Inbox,
  'settings': Settings,
  'code': Code,
  'coffee': Coffee,
  'moon': Moon,
  'file-text': FileText,
  'shield': Shield,
  'target': Zap
};

export default function TimelineView({ 
  tasks, 
  onToggleComplete, 
  onDeleteTask, 
  onOpenSubtasks, 
  onPrioritize,
  prioritizationInfo 
}) {
  const [selectedDay, setSelectedDay] = useState(4); // 4 September 2026

  const daysOfWeek = [
    { name: 'Sun', num: 30 },
    { name: 'Mon', num: 31 },
    { name: 'Tue', num: 1 },
    { name: 'Wed', num: 2 },
    { name: 'Thu', num: 3 },
    { name: 'Fri', num: 4 },
    { name: 'Sat', num: 5 },
  ];

  const scheduledTasks = tasks.filter(t => t.status !== 'inbox');

  return (
    <div className="view-content animate-fade-in">
      {/* Date Header matching reference tl-1.jpeg */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: '700', letterSpacing: '-0.03em' }}>
            4 September 2026
          </h2>
          <span style={{ fontSize: '18px', color: 'var(--solid-coral)', fontWeight: '600' }}>›</span>
        </div>

        <button 
          onClick={onPrioritize}
          id="btn-xgboost-prioritize"
          title="Run local XGBoost task ranking"
          style={{
            fontSize: '12px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            borderRadius: 'var(--radius-xs)',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)'
          }}
        >
          <Zap size={13} color="var(--solid-coral)" />
          <span>Prioritize</span>
        </button>
      </div>

      {/* Day Strip (Matching tl-1.jpeg) */}
      <div className="day-strip">
        {daysOfWeek.map((day) => {
          const isSelected = selectedDay === day.num;
          return (
            <div
              key={day.num}
              className={`day-pill ${isSelected ? 'active' : ''}`}
              onClick={() => setSelectedDay(day.num)}
            >
              <span className="day-name">{day.name}</span>
              <span className="day-num">{day.num}</span>
              <div className="day-dots">
                <span className="dot-indicator" />
              </div>
            </div>
          );
        })}
      </div>

      {/* CPL Rest Alert if active */}
      {prioritizationInfo?.cpl_recommendation && (
        <div style={{
          background: 'var(--solid-blue-subtle)',
          border: '1px solid rgba(59, 130, 246, 0.2)',
          borderRadius: 'var(--radius-sm)',
          padding: '10px 14px',
          marginBottom: '18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Coffee size={15} color="var(--solid-blue)" />
            <span>
              <strong>CPL Pacing:</strong> Max {prioritizationInfo.cpl_recommendation.max_continuous_work_mins}m focus intervals to prevent cognitive fatigue.
            </span>
          </div>
          <span style={{ color: 'var(--solid-blue)', fontWeight: '600', fontSize: '11px' }}>
            {prioritizationInfo.cpl_recommendation.productive_laziness_status}
          </span>
        </div>
      )}

      {/* Vertical Timeline Stream */}
      <div className="timeline-stream">
        {scheduledTasks.length === 0 ? (
          <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            No tasks scheduled for today. Tap the + button to add one.
          </div>
        ) : (
          scheduledTasks.map((task) => {
            const IconComp = ICON_MAP[task.icon] || FileText;
            const isCompleted = task.status === 'completed';
            const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
            const completedSubtasks = subtasks.filter(st => st.completed).length;

            return (
              <React.Fragment key={task.id}>
                {/* Micro-Pause Rest Block */}
                {task.start_time === '14:30' && (
                  <div className="timeline-pause-entry">
                    <Coffee size={14} />
                    <span>Zzz Pause concluded. Onwards!</span>
                  </div>
                )}

                <div className="timeline-entry">
                  {/* Left Time Label */}
                  <div className="timeline-time">
                    {task.start_time || '08:00'}
                  </div>

                  {/* Solid Colored Timeline Node Icon */}
                  <div 
                    className="timeline-node-icon"
                    style={{ background: task.color || 'var(--solid-coral)' }}
                  >
                    <IconComp size={15} />
                  </div>

                  {/* Task Card Body */}
                  <div className={`timeline-card ${isCompleted ? 'completed' : ''}`}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="task-title">{task.title}</div>
                      {task.description && (
                        <div className="task-desc">{task.description}</div>
                      )}
                      
                      <div className="task-meta-tags">
                        <span className="meta-tag">{task.category}</span>
                        
                        {/* Subtasks Progress Badge */}
                        {subtasks.length > 0 && (
                          <div 
                            className="subtask-badge"
                            onClick={() => onOpenSubtasks(task)}
                            title="Open subtasks checklist"
                          >
                            <ListTodo size={10} style={{ display: 'inline', marginRight: '3px' }} />
                            <span>{completedSubtasks}/{subtasks.length} ›</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Completion Ring on Right */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        className={`completion-check-ring ${isCompleted ? 'checked' : ''}`}
                        onClick={() => onToggleComplete(task)}
                        title={isCompleted ? "Mark incomplete" : "Mark completed"}
                        id={`check-task-${task.id}`}
                      >
                        {isCompleted && <Check size={12} strokeWidth={3} />}
                      </button>

                      <button
                        className="btn-delete-hover"
                        onClick={() => onDeleteTask(task.id)}
                        style={{ color: 'var(--text-muted)', padding: '4px', opacity: 0, transition: 'opacity 0.15s' }}
                        title="Delete task"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>
    </div>
  );
}
