import React, { useState, useMemo } from 'react';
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
  ListTodo,
  ChevronRight,
  Hash
} from 'lucide-react';
import DiscordEmbed from '../components/discord/DiscordEmbed';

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
  tasks = [],
  isLoading = false,
  searchQuery = '',
  onToggleComplete,
  onEditTask,
  onDeleteTask,
  onOpenSubtasks,
  onOpenAddModal,
  onContextMenuTask,
  onPrioritize,
  prioritizationInfo,
  selectedDate,
  onSelectDate,
  authorName = 'admin'
}) {
  const [today] = useState(() => new Date());
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  const toLocalISO = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const daysOfWeek = useMemo(() => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - today.getDay() + i);
      return {
        name: dayNames[d.getDay()],
        num: d.getDate(),
        fullDate: toLocalISO(d),
        isToday: d.toDateString() === today.toDateString()
      };
    });
  }, [today]);

  const effectiveDate = selectedDate || toLocalISO(today);
  const currentDayObj = daysOfWeek.find(d => d.fullDate === effectiveDate) || daysOfWeek.find(d => d.isToday);
  const selectedDay = currentDayObj?.num;

  const handleSelectDay = (dayNum) => {
    const dayObj = daysOfWeek.find(d => d.num === dayNum);
    if (dayObj && onSelectDate) onSelectDate(dayObj.fullDate);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchingDateTasks = currentDayObj
    ? tasks.filter((t) => {
        if (t.status === 'inbox' || t.scheduled_date !== currentDayObj.fullDate) return false;
        if (!normalizedQuery) return true;
        return (
          (t.title || '').toLowerCase().includes(normalizedQuery) ||
          (t.description || '').toLowerCase().includes(normalizedQuery) ||
          (t.category || '').toLowerCase().includes(normalizedQuery)
        );
      })
    : [];
  const scheduledTasks = matchingDateTasks;

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const parsedDayDate = currentDayObj ? new Date(`${currentDayObj.fullDate}T00:00:00`) : today;
  const formattedHeaderDate = currentDayObj
    ? `${currentDayObj.name}, ${monthNames[parsedDayDate.getMonth()]} ${currentDayObj.num}`
    : `${today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`;

  if (isLoading) {
    return (
      <div className="discord-timeline-feed" style={{ padding: '20px', flex: 1 }}>
        <div className="skeleton skeleton-card" style={{ height: 110, marginBottom: 16 }} />
        <div className="skeleton skeleton-card" style={{ height: 180 }} />
      </div>
    );
  }

  return (
    <div className="discord-timeline-feed" style={{ padding: '16px 20px', flex: 1 }}>
      {/* Channel Topic Header */}
      <div className="discord-channel-welcome" style={{ padding: '16px 0 24px 0' }}>
        <div style={{
          width: '68px',
          height: '68px',
          borderRadius: '50%',
          backgroundColor: '#4E5058',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          marginBottom: '12px'
        }}>
          <Hash size={42} aria-hidden="true" />
        </div>
        <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#F2F3F5', margin: '0 0 6px 0', textWrap: 'pretty' }}>
          Welcome to #today-schedule!
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--discord-text-secondary)', margin: 0, maxWidth: '600px' }}>
          This is the start of the #today-schedule channel. Inspect your daily schedule, track tasks, and trigger CPL optimization.
        </p>
      </div>

      {/* Top Controls: Day Picker & CPL Prioritize */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '12px 16px',
        backgroundColor: '#2B2D31',
        borderRadius: '8px',
        marginBottom: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto' }}>
          {daysOfWeek.map((day) => {
            const isSelected = selectedDay === day.num;
            return (
              <button
                key={day.num}
                type="button"
                onClick={() => handleSelectDay(day.num)}
                className={`timeline-day-btn ${isSelected ? 'selected' : ''}`}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  backgroundColor: isSelected ? '#5865F2' : '#1E1F22',
                  color: isSelected ? '#FFFFFF' : '#B5BAC1',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  minWidth: '44px',
                  transition: 'background-color 100ms ease'
                }}
              >
                <span style={{ fontSize: '11px', fontWeight: '600', textTransform: 'uppercase' }}>
                  {day.name}
                </span>
                <span style={{ fontSize: '14px', fontWeight: '700' }}>
                  {day.num}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {onOpenAddModal && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="btn-secondary"
              style={{ fontSize: '13px', padding: '8px 14px' }}
            >
              New Task
            </button>
          )}
          <button
            type="button"
            onClick={onPrioritize}
            id="btn-xgboost-prioritize"
            className="discord-btn-primary"
            title="Compute optimal schedule sequence with CPL energy constraints"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#5865F2',
              color: '#FFFFFF',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '13px'
            }}
          >
            <Zap size={14} color="#FFFFFF" strokeWidth={2.2} aria-hidden="true" />
            <span>Prioritize</span>
          </button>
        </div>
      </div>

      {/* Date Divider */}
      <div className="discord-date-divider">
        <span className="discord-date-label">
          {formattedHeaderDate.toUpperCase()}
        </span>
      </div>

      {prioritizationInfo?.cpl_recommendation && (
        <div style={{
          backgroundColor: '#2B2D31',
          boxShadow: 'inset 3px 0 0 var(--discord-blurple)',
          borderRadius: '4px',
          padding: '12px 16px',
          margin: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#DBDEE1', fontSize: '13px' }}>
            <Coffee size={15} color="var(--discord-mention-text)" aria-hidden="true" />
            <span>
              <strong>Computational Rest:</strong> Max {prioritizationInfo.cpl_recommendation.max_continuous_work_mins}m continuous focus epochs.
            </span>
          </div>
          <span style={{ color: 'var(--discord-mention-text)', fontWeight: '600', fontSize: '12px' }}>
            {prioritizationInfo.cpl_recommendation.productive_laziness_status}
          </span>
        </div>
      )}

      {/* Flat Message Stream (NO BUBBLES!) */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {scheduledTasks.length === 0 ? (
          <div className="card" style={{
            textAlign: 'center',
            padding: '36px 20px',
            backgroundColor: '#2B2D31',
            borderRadius: '8px',
            color: 'var(--discord-text-secondary)',
            margin: '16px'
          }}>
            <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '4px', color: '#F2F3F5' }}>
              No Scheduled Tasks
            </div>
            <p style={{ fontSize: '14px', margin: 0 }}>
              Your schedule for this day is clear. Tap the + button to add an agenda item.
            </p>
          </div>
        ) : (
          scheduledTasks.map((task) => {
            const IconComp = ICON_MAP[task.icon] || FileText;
            const isCompleted = task.status === 'completed';
            const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
            const completedSubtasks = subtasks.filter(st => st.completed).length;

            const embedData = {
              title: `${task.start_time || '09:00'} • ${task.category || 'General'}`,
              description: task.description || null,
              fields: [
                { label: 'ENERGY', value: `${task.energy_points || 2} pts`, inline: true },
                { label: 'RESTORATIVE', value: task.is_restorative ? 'Yes' : 'No', inline: true },
                ...(subtasks.length > 0 ? [{ label: 'SUBTASKS', value: `${completedSubtasks}/${subtasks.length} done`, inline: true }] : [])
              ],
              footer: `Task ID #${task.id}`
            };

            return (
              <div
                key={task.id}
                className={`discord-message-row ${isCompleted ? 'is-completed' : ''}`}
                id={`task-row-${task.id}`}
                onContextMenu={(e) => {
                  if (onContextMenuTask) {
                    e.preventDefault();
                    onContextMenuTask(e, task);
                  }
                }}
              >
                {/* 40px Avatar */}
                <div className="discord-message-avatar">
                  {task.icon ? <IconComp size={20} /> : 'A'}
                </div>

                {/* Content */}
                <div className="discord-message-content">
                  <div className="discord-message-header">
                    <span className="discord-message-author">{authorName}</span>
                    <span className="discord-app-badge">APP</span>
                    <span className="discord-message-timestamp">
                      Today at {task.start_time || '09:00 AM'}
                    </span>
                  </div>

                  <div className="discord-message-body">
                    <button
                      className={`completion-check-ring ${isCompleted ? 'checked' : ''} discord-task-checkbox`}
                      onClick={() => onToggleComplete(task)}
                      title={isCompleted ? "Mark as incomplete" : "Mark as completed"}
                      id={`check-task-${task.id}`}
                      aria-label="Toggle task completion"
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={16} className="text-status-online" />
                      ) : (
                        <Check size={14} color="#949BA4" />
                      )}
                    </button>

                    <span className={`discord-message-text ${isCompleted ? 'text-strikethrough' : ''}`}>
                      {editingId === task.id ? (
                        <input
                          type="text"
                          className="discord-edit-input"
                          value={editText}
                          aria-label="Edit task title"
                          onChange={(e) => setEditText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && editText.trim()) {
                              e.preventDefault();
                              if (onEditTask) onEditTask(task.id, editText.trim());
                              setEditingId(null);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              setEditingId(null);
                            }
                          }}
                          onBlur={() => setEditingId(null)}
                          autoFocus
                        />
                      ) : (
                        task.title
                      )}
                    </span>
                  </div>

                  {/* Discord Embed */}
                  <DiscordEmbed {...embedData} />

                  {/* Subtask Button */}
                  {subtasks.length > 0 && (
                    <div style={{ marginTop: '6px' }}>
                      <button
                        onClick={() => onOpenSubtasks(task)}
                        className="discord-tag-pill"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', border: 'none' }}
                        title="View subtasks"
                      >
                        <ListTodo size={12} />
                        <span>Subtasks ({completedSubtasks}/{subtasks.length})</span>
                        <ChevronRight size={10} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Floating Hover Actions */}
                <div className="discord-hover-actions" role="toolbar" aria-label="Task actions">
                  <button
                    type="button"
                    className="discord-action-btn"
                    onClick={() => onToggleComplete(task)}
                    title={isCompleted ? "Mark Incomplete" : "Mark Complete"}
                    aria-label={isCompleted ? "Mark Incomplete" : "Mark Complete"}
                  >
                    <Check size={15} aria-hidden="true" />
                  </button>
                  {onEditTask && (
                    <button
                      type="button"
                      className="discord-action-btn"
                      onClick={() => {
                        setEditingId(task.id);
                        setEditText(task.title || '');
                      }}
                      title="Edit task"
                      aria-label="Edit task"
                    >
                      <FileText size={14} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="discord-action-btn action-danger"
                    onClick={() => onDeleteTask(task.id)}
                    title="Delete task"
                    aria-label="Delete task"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
