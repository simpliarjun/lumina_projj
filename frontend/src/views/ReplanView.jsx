import React from 'react';
import { Inbox, Trash2, Check, ArrowRight } from 'lucide-react';

export default function ReplanView({ tasks, onReplanAction }) {
  const incompleteTasks = tasks.filter(t => t.status === 'scheduled');

  return (
    <div className="view-content animate-fade-in" style={{ maxWidth: '640px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '18px', letterSpacing: '-0.02em' }}>
        Replan
      </h2>

      {/* Hero Guidance Card matching replan-1.jpeg */}
      <div className="card" style={{ marginBottom: '24px', textAlign: 'center', padding: '28px 20px' }}>
        {/* Solid Capsule Graphic from replan-1.jpeg */}
        <div style={{
          width: '160px',
          height: '40px',
          borderRadius: '20px',
          margin: '0 auto 16px auto',
          display: 'flex',
          overflow: 'hidden',
          border: '1px solid var(--border-medium)'
        }}>
          <div style={{ flex: 1, background: 'var(--solid-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Inbox size={16} />
          </div>
          <div style={{ flex: 1, background: 'var(--solid-green)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Check size={16} strokeWidth={3} />
          </div>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', maxWidth: '420px', margin: '0 auto 16px auto', lineHeight: '1.5' }}>
          Every day, go through your incomplete tasks and decide how to handle each one.
        </p>

        {/* Legend from replan-1.jpeg */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '8px',
          background: 'var(--bg-input)',
          padding: '12px',
          borderRadius: 'var(--radius-sm)',
          fontSize: '11px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}>
            <Inbox size={13} color="var(--solid-blue)" />
            <span>Inbox</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}>
            <ArrowRight size={13} color="var(--solid-amber)" />
            <span>Reschedule</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}>
            <Trash2 size={13} color="#ef4444" />
            <span>Delete</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}>
            <Check size={13} color="var(--solid-green)" strokeWidth={3} />
            <span>Complete</span>
          </div>
        </div>
      </div>

      {/* Triage Queue */}
      <div>
        <div style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Pending Tasks ({incompleteTasks.length})
        </div>

        {incompleteTasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)', fontSize: '13px' }}>
            All tasks have been triaged! Your schedule is clear.
          </div>
        ) : (
          incompleteTasks.map((task) => (
            <div 
              key={task.id}
              className="card"
              style={{ marginBottom: '10px', padding: '14px 16px' }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '2px' }}>
                    {task.title}
                  </h4>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {task.start_time || '09:00'} • {task.duration_minutes || 30}m
                  </div>
                </div>

                <span className="meta-tag">{task.category}</span>
              </div>

              {/* Minimal Flat Action Buttons */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '6px',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: '10px'
              }}>
                <button
                  className="btn-secondary"
                  onClick={() => onReplanAction(task.id, 'move_to_inbox')}
                  style={{ justifyContent: 'center', fontSize: '11px', padding: '6px' }}
                  title="Move to Inbox"
                >
                  <Inbox size={12} color="var(--solid-blue)" />
                  <span>Inbox</span>
                </button>

                <button
                  className="btn-secondary"
                  onClick={() => onReplanAction(task.id, 'reschedule', '2026-09-05', '10:00')}
                  style={{ justifyContent: 'center', fontSize: '11px', padding: '6px' }}
                  title="Reschedule to Tomorrow"
                >
                  <ArrowRight size={12} color="var(--solid-amber)" />
                  <span>Reschedule</span>
                </button>

                <button
                  className="btn-secondary"
                  onClick={() => onReplanAction(task.id, 'delete')}
                  style={{ justifyContent: 'center', fontSize: '11px', padding: '6px', color: '#ef4444' }}
                  title="Delete"
                >
                  <Trash2 size={12} />
                  <span>Delete</span>
                </button>

                <button
                  className="btn-secondary"
                  onClick={() => onReplanAction(task.id, 'complete')}
                  style={{ justifyContent: 'center', fontSize: '11px', padding: '6px', color: 'var(--solid-green)' }}
                  title="Complete"
                >
                  <Check size={12} strokeWidth={3} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
