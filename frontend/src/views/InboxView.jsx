import React, { useState } from 'react';
import { Inbox, Plus, Trash2, ArrowRight } from 'lucide-react';

export default function InboxView({ inboxTasks, onOpenAddModal, onScheduleToTimeline, onDeleteTask }) {
  const [schedulingTaskId, setSchedulingTaskId] = useState(null);
  const [targetTime, setTargetTime] = useState("11:00");
  const targetDate = "2026-09-04";

  const handleConfirmSchedule = (task) => {
    onScheduleToTimeline(task.id, targetDate, targetTime);
    setSchedulingTaskId(null);
  };

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '640px', margin: '0 auto' }}>
      {/* Apple Notes Style Capture Hero */}
      <div style={{ textAlign: 'center', padding: 'var(--space-8) var(--space-4) var(--space-6) var(--space-4)' }}>
        <div style={{
          width: '64px',
          height: '64px',
          margin: '0 auto var(--space-4) auto',
          backgroundColor: 'var(--apple-blue-subtle)',
          borderRadius: 'var(--radius-card)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--apple-blue)'
        }}>
          <Inbox size={30} strokeWidth={1.8} />
        </div>

        <h2 style={{ 
          fontSize: 'var(--text-title-1)', 
          fontWeight: '700', 
          letterSpacing: '-0.025em',
          marginBottom: 'var(--space-2)',
          color: 'var(--label-primary)'
        }}>
          Unstructured Thoughts
        </h2>
        
        <p style={{ 
          color: 'var(--label-secondary)', 
          fontSize: 'var(--text-callout)', 
          maxWidth: '420px', 
          margin: '0 auto var(--space-5) auto', 
          lineHeight: '1.45' 
        }}>
          Quickly record incoming tasks and ideas as they occur. Seamlessly assign them to your schedule when you are ready.
        </p>

        <button 
          className="btn-primary"
          onClick={() => onOpenAddModal('inbox')}
          id="btn-new-inbox-task"
          style={{ padding: '10px 20px', borderRadius: 'var(--radius-pill)', gap: 'var(--space-2)' }}
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Capture Thought</span>
        </button>
      </div>

      {/* Inset List of Captured Thoughts */}
      <div style={{ marginTop: 'var(--space-4)' }}>
        <div style={{ 
          fontSize: 'var(--text-caption)', 
          fontWeight: '600', 
          color: 'var(--label-secondary)', 
          marginBottom: 'var(--space-3)', 
          textTransform: 'uppercase', 
          letterSpacing: '0.04em' 
        }}>
          Pending Queue ({inboxTasks.length})
        </div>

        {inboxTasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--label-secondary)' }}>
            <div style={{ fontSize: 'var(--text-headline)', fontWeight: '600', color: 'var(--label-primary)', marginBottom: '4px' }}>
              Your Queue is Clear
            </div>
            <p style={{ fontSize: 'var(--text-subheadline)' }}>
              No loose thoughts waiting to be triaged.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {inboxTasks.map((task) => (
              <div 
                key={task.id} 
                className="card" 
                style={{ padding: 'var(--space-4) var(--space-5)' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h4 style={{ 
                      fontSize: 'var(--text-headline)', 
                      fontWeight: '600', 
                      marginBottom: '3px',
                      color: 'var(--label-primary)' 
                    }}>
                      {task.title}
                    </h4>
                    {task.description && (
                      <p style={{ 
                        fontSize: 'var(--text-subheadline)', 
                        color: 'var(--label-secondary)', 
                        marginBottom: 'var(--space-2)' 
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
                        {task.category || 'General'}
                      </span>
                      <span style={{
                        fontSize: 'var(--text-caption)',
                        color: 'var(--apple-orange)',
                        backgroundColor: 'var(--apple-orange-subtle)',
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-xs)',
                        fontWeight: '600'
                      }}>
                        {task.energy_points || 2} EP
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    {schedulingTaskId === task.id ? (
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: 'var(--space-1)', 
                        backgroundColor: 'var(--system-fill)', 
                        padding: '3px 6px', 
                        borderRadius: 'var(--radius-control)' 
                      }}>
                        <input 
                          type="time" 
                          value={targetTime} 
                          onChange={(e) => setTargetTime(e.target.value)}
                          style={{ padding: '4px 6px', fontSize: 'var(--text-caption)', width: '85px' }}
                        />
                        <button 
                          className="btn-primary" 
                          style={{ padding: '4px 10px', fontSize: 'var(--text-caption)' }}
                          onClick={() => handleConfirmSchedule(task)}
                        >
                          OK
                        </button>
                        <button 
                          style={{ color: 'var(--label-secondary)', fontSize: '11px', padding: '4px 6px' }}
                          onClick={() => setSchedulingTaskId(null)}
                          title="Cancel"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button 
                        className="btn-secondary"
                        style={{ padding: '6px 12px', fontSize: 'var(--text-footnote)' }}
                        onClick={() => setSchedulingTaskId(task.id)}
                        title="Assign to daily schedule"
                      >
                        <span>Schedule</span>
                        <ArrowRight size={12} strokeWidth={2} />
                      </button>
                    )}

                    <button 
                      onClick={() => onDeleteTask(task.id)}
                      style={{ color: 'var(--label-tertiary)', padding: '6px' }}
                      title="Delete thought"
                      aria-label="Delete"
                    >
                      <Trash2 size={15} strokeWidth={1.8} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
