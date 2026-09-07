import React from 'react';
import { Inbox, Trash2, Check, ArrowRight, RotateCw } from 'lucide-react';

export default function ReplanView({ tasks, onReplanAction }) {
  const incompleteTasks = tasks.filter(t => t.status === 'scheduled');

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '680px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 'var(--space-5)' }}>
        <div style={{ fontSize: 'var(--text-footnote)', fontWeight: '500', color: 'var(--apple-blue)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Triage
        </div>
        <h2 style={{ fontSize: 'var(--text-title-1)', fontWeight: '700', letterSpacing: '-0.025em', color: 'var(--label-primary)', marginTop: '2px' }}>
          Schedule Review & Replan
        </h2>
      </div>

      {/* Instructional Overview Card */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-2)' }}>
          <RotateCw size={18} color="var(--apple-blue)" strokeWidth={2.2} />
          <span className="card-title">Daily Workload Adjustment</span>
        </div>
        <p style={{ fontSize: 'var(--text-callout)', color: 'var(--label-secondary)', lineHeight: '1.45' }}>
          Review pending agenda items from your previous schedule and decide whether to reschedule them, return them to your inbox queue, or mark them as completed.
        </p>

        {/* Legend / Action Guide */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 'var(--space-2)',
          marginTop: 'var(--space-4)',
          paddingTop: 'var(--space-3)',
          borderTop: '1px solid var(--separator)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-caption)' }}>
            <Inbox size={13} color="var(--apple-blue)" strokeWidth={2} />
            <span style={{ color: 'var(--label-secondary)' }}>Inbox</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-caption)' }}>
            <ArrowRight size={13} color="var(--apple-orange)" strokeWidth={2} />
            <span style={{ color: 'var(--label-secondary)' }}>Reschedule</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-caption)' }}>
            <Trash2 size={13} color="var(--apple-red)" strokeWidth={2} />
            <span style={{ color: 'var(--label-secondary)' }}>Delete</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-caption)' }}>
            <Check size={13} color="var(--apple-green)" strokeWidth={2.5} />
            <span style={{ color: 'var(--label-secondary)' }}>Complete</span>
          </div>
        </div>
      </div>

      {/* Task Queue */}
      <div>
        <div style={{ 
          fontSize: 'var(--text-caption)', 
          fontWeight: '600', 
          color: 'var(--label-secondary)', 
          marginBottom: 'var(--space-3)', 
          textTransform: 'uppercase', 
          letterSpacing: '0.04em' 
        }}>
          Incomplete Agenda Items ({incompleteTasks.length})
        </div>

        {incompleteTasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 'var(--space-10) var(--space-4)', color: 'var(--label-secondary)' }}>
            <div style={{ fontSize: 'var(--text-headline)', fontWeight: '600', color: 'var(--label-primary)', marginBottom: '4px' }}>
              All Caught Up
            </div>
            <p style={{ fontSize: 'var(--text-subheadline)' }}>
              No tasks require triage. Your schedule is up to date.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {incompleteTasks.map((task) => (
              <div 
                key={task.id}
                className="card"
                style={{ padding: 'var(--space-4) var(--space-5)' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                  <div>
                    <h4 style={{ 
                      fontSize: 'var(--text-headline)', 
                      fontWeight: '600', 
                      marginBottom: '2px',
                      color: 'var(--label-primary)' 
                    }}>
                      {task.title}
                    </h4>
                    <div style={{ fontSize: 'var(--text-caption)', color: 'var(--label-secondary)' }}>
                      Scheduled: {task.start_time || '09:00'} • Duration: {task.duration_minutes || 30}m
                    </div>
                  </div>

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
                </div>

                {/* Restrained Apple Action Buttons */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 'var(--space-2)',
                  borderTop: '1px solid var(--separator)',
                  paddingTop: 'var(--space-3)'
                }}>
                  <button
                    className="btn-secondary"
                    onClick={() => onReplanAction(task.id, 'move_to_inbox')}
                    style={{ 
                      fontSize: 'var(--text-caption)', 
                      padding: '6px 8px',
                      gap: 'var(--space-1)',
                      color: 'var(--apple-blue)'
                    }}
                    title="Send to Inbox"
                  >
                    <Inbox size={13} strokeWidth={2} />
                    <span>To Inbox</span>
                  </button>

                  <button
                    className="btn-secondary"
                    onClick={() => onReplanAction(task.id, 'reschedule', '2026-09-05', '10:00')}
                    style={{ 
                      fontSize: 'var(--text-caption)', 
                      padding: '6px 8px',
                      gap: 'var(--space-1)',
                      color: 'var(--apple-orange)'
                    }}
                    title="Reschedule for tomorrow"
                  >
                    <ArrowRight size={13} strokeWidth={2} />
                    <span>Tomorrow</span>
                  </button>

                  <button
                    className="btn-secondary"
                    onClick={() => onReplanAction(task.id, 'delete')}
                    style={{ 
                      fontSize: 'var(--text-caption)', 
                      padding: '6px 8px',
                      gap: 'var(--space-1)',
                      color: 'var(--apple-red)'
                    }}
                    title="Delete task"
                  >
                    <Trash2 size={13} strokeWidth={2} />
                    <span>Delete</span>
                  </button>

                  <button
                    className="btn-secondary"
                    onClick={() => onReplanAction(task.id, 'complete')}
                    style={{ 
                      fontSize: 'var(--text-caption)', 
                      padding: '6px 8px',
                      gap: 'var(--space-1)',
                      color: 'var(--apple-green)'
                    }}
                    title="Mark as completed"
                  >
                    <Check size={13} strokeWidth={2.5} />
                    <span>Done</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
