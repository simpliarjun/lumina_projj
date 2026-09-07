import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function TaskModal({ isOpen, onClose, onSave, defaultStatus = 'scheduled' }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Work');
  const [startTime, setStartTime] = useState('10:00');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [status, setStatus] = useState(defaultStatus);
  const [subtasksText, setSubtasksText] = useState('');

  const color = '#0071E3'; // Canonical Apple Blue
  const icon = 'file-text';
  const energyPoints = 2;
  const scheduledDate = '2026-09-04';

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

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
      scheduled_date: status === 'scheduled' ? scheduledDate : null,
      start_time: status === 'scheduled' ? startTime : null,
      duration_minutes: parseInt(durationMinutes),
      estimated_hours: durationMinutes / 60.0,
      complexity: 2,
      revenue: 0.0,
      status,
      subtasks: parsedSubtasks
    });

    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={e => e.stopPropagation()}>
        <div className="modal-sheet-header">
          <h3 style={{ fontSize: 'var(--text-headline)', fontWeight: '600', color: 'var(--label-primary)' }}>
            {status === 'inbox' ? 'Capture Thought' : 'New Task'}
          </h3>
          <button onClick={onClose} style={{ color: 'var(--label-tertiary)', padding: '4px' }} aria-label="Close">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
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
      </div>
    </div>
  );
}
