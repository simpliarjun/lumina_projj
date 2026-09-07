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
  ListTodo,
  ChevronRight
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
      {/* Date Header matching Apple Calendar HIG */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        marginBottom: 'var(--space-5)' 
      }}>
        <div>
          <div style={{ fontSize: 'var(--text-footnote)', fontWeight: '500', color: 'var(--apple-blue)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Schedule
          </div>
          <h2 style={{ 
            fontSize: 'var(--text-title-1)', 
            fontWeight: '700', 
            letterSpacing: '-0.025em',
            color: 'var(--label-primary)',
            marginTop: '2px'
          }}>
            Friday, September 4
          </h2>
        </div>

        <button 
          onClick={onPrioritize}
          id="btn-xgboost-prioritize"
          className="btn-secondary"
          title="Compute optimal schedule sequence with CPL energy constraints"
          style={{ gap: 'var(--space-2)' }}
        >
          <Zap size={14} color="var(--apple-blue)" strokeWidth={2.2} />
          <span>Prioritize</span>
        </button>
      </div>

      {/* Apple Calendar Style Day Strip */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: 'var(--space-2)',
        marginBottom: 'var(--space-6)',
        backgroundColor: 'var(--system-card-bg)',
        padding: 'var(--space-2)',
        borderRadius: 'var(--radius-card)',
        border: '1px solid var(--separator)',
        boxShadow: 'var(--shadow-subtle)'
      }}>
        {daysOfWeek.map((day) => {
          const isSelected = selectedDay === day.num;
          return (
            <button
              key={day.num}
              onClick={() => setSelectedDay(day.num)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: 'var(--space-3) 0',
                borderRadius: 'var(--radius-control)',
                backgroundColor: isSelected ? 'var(--apple-blue)' : 'transparent',
                color: isSelected ? '#FFFFFF' : 'var(--label-secondary)',
                transition: 'all var(--transition-quick)'
              }}
            >
              <span style={{ 
                fontSize: 'var(--text-caption)', 
                fontWeight: isSelected ? '600' : '500',
                opacity: isSelected ? 0.9 : 0.7,
                textTransform: 'uppercase'
              }}>
                {day.name}
              </span>
              <span style={{ 
                fontSize: 'var(--text-headline)', 
                fontWeight: '700', 
                marginTop: '2px',
                color: isSelected ? '#FFFFFF' : 'var(--label-primary)'
              }}>
                {day.num}
              </span>
            </button>
          );
        })}
      </div>

      {/* CPL Rest Alert if active */}
      {prioritizationInfo?.cpl_recommendation && (
        <div style={{
          backgroundColor: 'var(--apple-blue-subtle)',
          border: '1px solid rgba(0, 113, 227, 0.2)',
          borderRadius: 'var(--radius-control)',
          padding: 'var(--space-3) var(--space-4)',
          marginBottom: 'var(--space-5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 'var(--text-footnote)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Coffee size={15} color="var(--apple-blue)" strokeWidth={2} />
            <span style={{ color: 'var(--label-primary)' }}>
              <strong>Computational Rest:</strong> Max {prioritizationInfo.cpl_recommendation.max_continuous_work_mins}m continuous focus epochs.
            </span>
          </div>
          <span style={{ color: 'var(--apple-blue)', fontWeight: '600', fontSize: 'var(--text-caption)' }}>
            {prioritizationInfo.cpl_recommendation.productive_laziness_status}
          </span>
        </div>
      )}

      {/* Vertical Timeline Stream (Apple Reminders Inset List Style) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {scheduledTasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 'var(--space-12) var(--space-6)', color: 'var(--label-secondary)' }}>
            <div style={{ fontSize: 'var(--text-headline)', fontWeight: '600', marginBottom: '4px', color: 'var(--label-primary)' }}>
              No Scheduled Tasks
            </div>
            <p style={{ fontSize: 'var(--text-subheadline)' }}>
              Your schedule for this day is clear. Tap the + button to add an agenda item.
            </p>
          </div>
        ) : (
          scheduledTasks.map((task) => {
            const IconComp = ICON_MAP[task.icon] || FileText;
            const isCompleted = task.status === 'completed';
            const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
            const completedSubtasks = subtasks.filter(st => st.completed).length;

            return (
              <React.Fragment key={task.id}>
                {/* Rest Break Interval */}
                {task.start_time === '14:30' && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    padding: 'var(--space-2) var(--space-4)',
                    color: 'var(--label-secondary)',
                    fontSize: 'var(--text-caption)',
                    fontWeight: '500'
                  }}>
                    <Coffee size={13} color="var(--apple-blue)" />
                    <span>Scheduled Recovery Pause Concluded</span>
                  </div>
                )}

                <div 
                  className="card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-4)',
                    padding: 'var(--space-4) var(--space-5)',
                    opacity: isCompleted ? 0.6 : 1,
                    transition: 'opacity var(--transition-quick)'
                  }}
                >
                  {/* Completion Ring (Apple Reminders Style) */}
                  <button
                    className={`completion-check-ring ${isCompleted ? 'checked' : ''}`}
                    onClick={() => onToggleComplete(task)}
                    title={isCompleted ? "Mark as incomplete" : "Mark as completed"}
                    id={`check-task-${task.id}`}
                    aria-label="Toggle task completion"
                  >
                    {isCompleted && <Check size={12} strokeWidth={3} />}
                  </button>

                  {/* Task Details */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: '2px' }}>
                      <span style={{
                        fontSize: 'var(--text-footnote)',
                        fontWeight: '600',
                        color: 'var(--label-secondary)',
                        fontVariantNumeric: 'tabular-nums'
                      }}>
                        {task.start_time || '09:00'}
                      </span>
                      <span style={{ color: 'var(--separator-opaque)' }}>•</span>
                      <span style={{ 
                        fontSize: 'var(--text-headline)', 
                        fontWeight: '600',
                        color: 'var(--label-primary)',
                        textDecoration: isCompleted ? 'line-through' : 'none'
                      }}>
                        {task.title}
                      </span>
                    </div>

                    {task.description && (
                      <p style={{ 
                        fontSize: 'var(--text-subheadline)', 
                        color: 'var(--label-secondary)', 
                        marginTop: '2px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {task.description}
                      </p>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                      <span style={{
                        fontSize: 'var(--text-caption)',
                        color: 'var(--label-secondary)',
                        backgroundColor: 'var(--system-fill)',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-xs)',
                        fontWeight: '500'
                      }}>
                        {task.category || 'Work'}
                      </span>

                      {/* Subtasks Progress */}
                      {subtasks.length > 0 && (
                        <button 
                          onClick={() => onOpenSubtasks(task)}
                          style={{
                            fontSize: 'var(--text-caption)',
                            color: 'var(--apple-blue)',
                            backgroundColor: 'var(--apple-blue-subtle)',
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-xs)',
                            fontWeight: '600',
                            gap: '3px'
                          }}
                          title="View subtasks"
                        >
                          <ListTodo size={11} strokeWidth={2} />
                          <span>{completedSubtasks}/{subtasks.length}</span>
                          <ChevronRight size={10} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--system-fill)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--label-secondary)'
                    }}>
                      <IconComp size={15} strokeWidth={1.8} />
                    </div>

                    <button
                      onClick={() => onDeleteTask(task.id)}
                      style={{ 
                        color: 'var(--label-tertiary)', 
                        padding: '6px', 
                        borderRadius: 'var(--radius-control)' 
                      }}
                      title="Delete task"
                      aria-label="Delete task"
                    >
                      <Trash2 size={15} strokeWidth={1.8} />
                    </button>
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
