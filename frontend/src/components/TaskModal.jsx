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

  const color = '#ff5740';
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
    <div className="modal-overlay animate-fade-in" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px' }}>
        <div className="modal-header">
          <h3 className="modal-title">
            {status === 'inbox' ? 'Capture Thought' : 'New Task'}
          </h3>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <span className="form-label">Title</span>
            <input 
              type="text" 
              required
              placeholder="Task or thought title..." 
              value={title} 
              onChange={e => setTitle(e.target.value)}
              style={{ width: '100%' }}
              autoFocus
            />
          </div>

          <div className="form-group">
            <span className="form-label">Notes</span>
            <textarea 
              rows={2}
              placeholder="Add short details..." 
              value={description} 
              onChange={e => setDescription(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <span className="form-label">Category</span>
              <select value={category} onChange={e => setCategory(e.target.value)} style={{ width: '100%' }}>
                <option value="Work">Work</option>
                <option value="Code">Code</option>
                <option value="Health">Health</option>
                <option value="Personal">Personal</option>
              </select>
            </div>

            <div className="form-group">
              <span className="form-label">Destination</span>
              <select value={status} onChange={e => setStatus(e.target.value)} style={{ width: '100%' }}>
                <option value="scheduled">Timeline</option>
                <option value="inbox">Inbox</option>
              </select>
            </div>
          </div>

          {status === 'scheduled' && (
            <div className="form-row">
              <div className="form-group">
                <span className="form-label">Start Time</span>
                <input 
                  type="time" 
                  value={startTime} 
                  onChange={e => setStartTime(e.target.value)} 
                  style={{ width: '100%' }}
                />
              </div>

              <div className="form-group">
                <span className="form-label">Duration (Mins)</span>
                <input 
                  type="number" 
                  min="5" 
                  step="5"
                  value={durationMinutes} 
                  onChange={e => setDurationMinutes(e.target.value)} 
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <span className="form-label">Subtasks (one per line)</span>
            <textarea 
              rows={2}
              placeholder="Step 1&#10;Step 2" 
              value={subtasksText} 
              onChange={e => setSubtasksText(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" id="btn-submit-task">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
