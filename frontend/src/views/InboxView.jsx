import React, { useState } from 'react';
import { Inbox, Plus, Trash2, Calendar, Clock, Edit3, Check } from 'lucide-react';
import { getLocalDateISO } from '../components/discord/discordConstants';

export default function InboxView({
  inboxTasks = [],
  isLoading = false,
  searchQuery = '',
  onOpenAddModal,
  onToggleComplete,
  onEditTask,
  onScheduleToTimeline,
  onDeleteTask,
  onContextMenuTask,
  selectedTimelineDate,
  authorName = 'admin'
}) {
  const [schedulingTaskId, setSchedulingTaskId] = useState(null);
  const [targetTime, setTargetTime] = useState("11:00");
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const targetDate = selectedTimelineDate || getLocalDateISO();

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleTasks = normalizedQuery
    ? inboxTasks.filter(
        (t) =>
          (t.title || '').toLowerCase().includes(normalizedQuery) ||
          (t.description || '').toLowerCase().includes(normalizedQuery)
      )
    : inboxTasks;

  const handleConfirmSchedule = (task) => {
    onScheduleToTimeline(task.id, targetDate, targetTime);
    setSchedulingTaskId(null);
  };

  if (isLoading) {
    return (
      <div className="discord-timeline-feed" style={{ padding: '20px', flex: 1 }}>
        <div className="skeleton skeleton-card" style={{ height: 110, marginBottom: 16 }} />
        <div className="skeleton skeleton-card" style={{ height: 180 }} />
      </div>
    );
  }

  return (
    <div className="discord-timeline-feed" style={{ padding: '16px 20px', flex: 1, maxWidth: '840px' }}>
      {/* Welcome Header */}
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
          <Inbox size={36} />
        </div>
        <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#F2F3F5', margin: '0 0 6px 0', textWrap: 'pretty' }}>
          Unstructured Thoughts
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--discord-text-secondary)', margin: '0 0 16px 0', lineHeight: 1.4 }}>
          Quickly record incoming tasks and ideas as they occur. Seamlessly assign them to your schedule when you are ready.
        </p>

        <button
          type="button"
          className="discord-btn-primary"
          onClick={() => onOpenAddModal('inbox')}
          id="btn-new-inbox-task"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#5865F2',
            color: '#FFFFFF',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '14px'
          }}
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Capture Thought</span>
        </button>
      </div>

      {/* Date / Section Divider */}
      <div className="discord-date-divider">
        <span className="discord-date-label">
          PENDING QUEUE ({visibleTasks.length})
        </span>
      </div>

      {/* Message List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {visibleTasks.length === 0 ? (
          <div className="card" style={{
            textAlign: 'center',
            padding: '36px 20px',
            backgroundColor: '#2B2D31',
            borderRadius: '8px',
            color: 'var(--discord-text-secondary)',
            margin: '16px 0'
          }}>
            <div style={{ fontSize: '16px', fontWeight: '600', color: '#F2F3F5', marginBottom: '4px' }}>
              Your Queue is Clear
            </div>
            <p style={{ fontSize: '14px', margin: 0 }}>
              No loose thoughts waiting to be triaged.
            </p>
          </div>
        ) : (
          visibleTasks.map((task) => {
            const isScheduling = schedulingTaskId === task.id;

            return (
              <div
                key={task.id}
                className="discord-message-row"
                style={{ padding: '8px 16px', borderRadius: '4px' }}
                onContextMenu={(e) => {
                  if (onContextMenuTask) {
                    e.preventDefault();
                    onContextMenuTask(e, task);
                  }
                }}
              >
                <div className="discord-message-avatar">
                  <Inbox size={18} />
                </div>

                <div className="discord-message-content">
                  <div className="discord-message-header">
                    <span className="discord-message-author">{authorName}</span>
                    <span className="discord-app-badge">APP</span>
                    <span className="discord-message-timestamp">Inbox Thought</span>
                  </div>

                  <div className="discord-message-body">
                    {editingId === task.id ? (
                      <input
                        type="text"
                        className="discord-edit-input"
                        value={editText}
                        aria-label="Edit thought title"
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
                      <span className="discord-message-text" style={{ fontWeight: '500' }}>
                        {task.title}
                      </span>
                    )}
                  </div>

                  {task.description && (
                    <p style={{ color: 'var(--discord-text-secondary)', fontSize: '13px', margin: '4px 0 0 0' }}>
                      {task.description}
                    </p>
                  )}

                  {/* Scheduling Action Box */}
                  {isScheduling ? (
                    <div style={{
                      marginTop: '10px',
                      padding: '12px',
                      backgroundColor: '#1E1F22',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#DBDEE1', fontSize: '13px' }}>
                        <Clock size={14} color="#5865F2" />
                        <span>Schedule at:</span>
                        <input
                          type="time"
                          value={targetTime}
                          onChange={(e) => setTargetTime(e.target.value)}
                          className="discord-settings-input"
                          style={{ width: '100px', height: '32px', padding: '0 6px', fontSize: '13px' }}
                        />
                      </div>
                      <button
                        type="button"
                        className="discord-btn-primary"
                        onClick={() => handleConfirmSchedule(task)}
                        style={{ padding: '6px 14px', fontSize: '12px' }}
                      >
                        Confirm Schedule
                      </button>
                      <button
                        type="button"
                        onClick={() => setSchedulingTaskId(null)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--discord-text-secondary)',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => setSchedulingTaskId(task.id)}
                        className="discord-tag-pill"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          border: 'none',
                          cursor: 'pointer',
                          backgroundColor: '#2B2D31',
                          color: 'var(--discord-mention-text)'
                        }}
                      >
                        <Calendar size={12} />
                        <span>Schedule to Timeline</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="discord-hover-actions" role="toolbar" aria-label="Task actions">
                  {onToggleComplete && (
                    <button
                      type="button"
                      className="discord-action-btn"
                      onClick={() => onToggleComplete(task)}
                      title="Mark Complete"
                      aria-label="Mark Complete"
                    >
                      <Check size={15} aria-hidden="true" />
                    </button>
                  )}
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
                      <Edit3 size={15} aria-hidden="true" />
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
