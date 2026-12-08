import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import FocusTrap from 'focus-trap-react';
import { getLocalDateISO } from './discord/discordConstants';

function TaskModalForm({ onClose, onSave, defaultStatus = 'scheduled', defaultDate = null, burnoutData = null }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Work');
  const [startTime, setStartTime] = useState('10:00');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [status, setStatus] = useState(defaultStatus);
  const [subtasksText, setSubtasksText] = useState('');
  const [recurrence, setRecurrence] = useState('');
  const [showFriction, setShowFriction] = useState(false);

  const color = '#5865F2';
  const icon = 'file-text';
  const energyPoints = 2;
  const scheduledDate = defaultDate || getLocalDateISO();

  const handleInitialSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (burnoutData?.warning_level === 'alert' && status === 'scheduled') {
      setShowFriction(true);
    } else {
      finalizeSubmit();
    }
  };

  const finalizeSubmit = (overrideStatus = null) => {
    const finalStatus = overrideStatus || status;
    const parsedSubtasks = subtasksText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map((st, idx) => ({ id: idx + 1, title: st, completed: false }));

    onSave({
      title,
      description,
      category,
      color,
      icon,
      energy_points: parseInt(energyPoints),
      scheduled_date: finalStatus === 'scheduled' ? scheduledDate : null,
      start_time: finalStatus === 'scheduled' ? startTime : null,
      duration_minutes: parseInt(durationMinutes),
      estimated_hours: durationMinutes / 60.0,
      complexity: 2,
      revenue: 0.0,
      status: finalStatus,
      subtasks: parsedSubtasks,
      recurrence_rule: recurrence || null
    });

    onClose();
  };

  return (
    <FocusTrap
      focusTrapOptions={{ allowOutsideClick: true, escapeDeactivates: true, onDeactivate: onClose }}
    >
      <div className="modal-overlay" onClick={onClose}>
        <div
          className="modal-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Task Modal"
          onClick={e => e.stopPropagation()}
        >
          <div className="modal-sheet-header">
            <h3 style={{ fontSize: 'var(--text-headline)', fontWeight: '600', color: 'var(--label-primary)' }}>
              {status === 'inbox' ? 'Capture Thought' : 'New Task'}
            </h3>
            <button type="button" onClick={onClose} style={{ color: 'var(--label-tertiary)', padding: '4px' }} aria-label="Close">
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          {showFriction ? (
            <div className="modal-sheet-body" style={{ textAlign: 'center', padding: 'var(--space-6) var(--space-4)' }}>
              <AlertTriangle size={32} color="var(--apple-orange)" style={{ margin: '0 auto var(--space-3)' }} />
              <h4 style={{ fontSize: 'var(--text-title-2)', fontWeight: '700', marginBottom: 'var(--space-2)' }}>
                High Capacity Load Detected
              </h4>
              <p style={{ color: 'var(--label-secondary)', marginBottom: 'var(--space-6)' }}>
                Your biometrics and telemetry suggest you are at high risk of burnout today. Consider moving this task to your inbox to protect your recovery.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <button type="button" className="btn-primary" onClick={() => finalizeSubmit('inbox')}>
                  Move to Inbox Queue
                </button>
                <button type="button" className="btn-secondary" onClick={() => finalizeSubmit('scheduled')}>
                  I must do this today
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleInitialSubmit}>
              <div className="modal-sheet-body">
                <div className="form-group">
                  <label className="form-label" htmlFor="task-title-input">Title</label>
                  <input
                    id="task-title-input"
                    type="text"
                    required
                    placeholder="Task title or thought..."
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    style={{ width: '100%' }}
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="task-desc-input">Notes</label>
                  <textarea
                    id="task-desc-input"
                    rows={2}
                    placeholder="Optional notes or details..."
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                  <div>
                    <label className="form-label" htmlFor="task-category-select">Category</label>
                    <select
                      id="task-category-select"
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <option value="Work">Work</option>
                      <option value="Code">Code</option>
                      <option value="Health">Health</option>
                      <option value="Personal">Personal</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label" htmlFor="task-status-select">Destination</label>
                    <select
                      id="task-status-select"
                      value={status}
                      onChange={e => setStatus(e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <option value="scheduled">Today's Schedule</option>
                      <option value="inbox">Inbox Queue</option>
                    </select>
                  </div>
                </div>

                {status === 'scheduled' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                      <div>
                        <label className="form-label" htmlFor="task-time-input">Start Time</label>
                        <input
                          id="task-time-input"
                          type="time"
                          value={startTime}
                          onChange={e => setStartTime(e.target.value)}
                          style={{ width: '100%' }}
                        />
                      </div>

                      <div>
                        <label className="form-label" htmlFor="task-duration-select">Duration</label>
                        <select
                          id="task-duration-select"
                          value={durationMinutes}
                          onChange={e => setDurationMinutes(e.target.value)}
                          style={{ width: '100%' }}
                        >
                          <option value={15}>15 minutes</option>
                          <option value={30}>30 minutes</option>
                          <option value={45}>45 minutes</option>
                          <option value={60}>1 hour</option>
                          <option value={90}>1.5 hours</option>
                          <option value={120}>2 hours</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                      <label className="form-label" htmlFor="task-recurrence-select">Recurrence</label>
                      <select
                        id="task-recurrence-select"
                        value={recurrence}
                        onChange={e => setRecurrence(e.target.value)}
                        style={{ width: '100%' }}
                      >
                        <option value="">None (One-off)</option>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="task-subtasks-input">Subtasks (1 per line)</label>
                  <textarea
                    id="task-subtasks-input"
                    rows={2}
                    placeholder="Review pull request&#10;Verify test suite"
                    value={subtasksText}
                    onChange={e => setSubtasksText(e.target.value)}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div className="modal-sheet-footer">
                <button type="button" className="btn-secondary" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" id="btn-save-task">
                  {status === 'inbox' ? 'Save Thought' : 'Add to Schedule'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </FocusTrap>
  );
}

export default function TaskModal({ isOpen, ...props }) {
  if (!isOpen) return null;
  return <TaskModalForm key={props.defaultStatus || 'scheduled'} {...props} />;
}
