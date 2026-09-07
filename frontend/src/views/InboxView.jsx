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
      {/* Hero Header matching Inbox -1.jpeg */}
      <div style={{ textAlign: 'center', padding: '36px 16px 24px 16px' }}>
        <div style={{
          width: '76px',
          height: '62px',
          margin: '0 auto 20px auto',
          background: 'var(--solid-coral-subtle)',
          border: '1px solid rgba(255, 87, 64, 0.25)',
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--solid-coral)'
        }}>
          <Inbox size={32} strokeWidth={2} />
        </div>

        <h2 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '8px', letterSpacing: '-0.02em' }}>
          Your Unstructured Thoughts
        </h2>
        
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '380px', margin: '0 auto 20px auto', lineHeight: '1.5' }}>
          Capture tasks and thoughts as they come. Move them to your timeline when you're ready to schedule.
        </p>

        <button 
          className="btn-primary"
          onClick={() => onOpenAddModal('inbox')}
          id="btn-new-inbox-task"
          style={{ padding: '10px 20px', borderRadius: 'var(--radius-full)' }}
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>New Inbox Task</span>
        </button>
      </div>

      {/* Captured Thoughts List */}
      <div style={{ marginTop: '16px' }}>
        <div style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Thoughts ({inboxTasks.length})
        </div>

        {inboxTasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '13px' }}>
            No pending thoughts. Tap the button above to capture anything on your mind.
          </div>
        ) : (
          inboxTasks.map((task) => (
            <div 
              key={task.id} 
              className="card" 
              style={{ marginBottom: '10px', padding: '14px 16px' }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '2px' }}>
                    {task.title}
                  </h4>
                  {task.description && (
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      {task.description}
                    </p>
                  )}
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className="meta-tag">{task.category || 'General'}</span>
                    <span className="meta-tag" style={{ color: '#ff7b69' }}>
                      🔥 {task.energy_points || 2} pts
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {schedulingTaskId === task.id ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-input)', padding: '4px 8px', borderRadius: 'var(--radius-xs)' }}>
                      <input 
                        type="time" 
                        value={targetTime} 
                        onChange={(e) => setTargetTime(e.target.value)}
                        style={{ padding: '3px 6px', fontSize: '11px', width: '85px' }}
                      />
                      <button 
                        className="btn-primary" 
                        style={{ padding: '4px 8px', fontSize: '11px' }}
                        onClick={() => handleConfirmSchedule(task)}
                      >
                        OK
                      </button>
                      <button 
                        style={{ color: 'var(--text-muted)', fontSize: '11px', padding: '0 4px' }}
                        onClick={() => setSchedulingTaskId(null)}
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button 
                      className="btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '11px' }}
                      onClick={() => setSchedulingTaskId(task.id)}
                      title="Move to timeline"
                    >
                      <span>Schedule</span>
                      <ArrowRight size={12} />
                    </button>
                  )}

                  <button 
                    onClick={() => onDeleteTask(task.id)}
                    style={{ color: 'var(--text-muted)', padding: '4px', opacity: 0.6 }}
                    title="Delete item"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
