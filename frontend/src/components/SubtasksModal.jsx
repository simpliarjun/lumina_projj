import React, { useState } from 'react';
import { X, Check, Plus } from 'lucide-react';
import FocusTrap from 'focus-trap-react';

export default function SubtasksModal({ isOpen, onClose, task, onToggleSubtask, onAddSubtask }) {
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  if (!isOpen || !task) return null;

  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const completedCount = subtasks.filter(s => s.completed).length;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    onAddSubtask(task.id, newSubtaskTitle.trim());
    setNewSubtaskTitle('');
  };

  return (
    <FocusTrap
      active={isOpen}
      focusTrapOptions={{ allowOutsideClick: true, escapeDeactivates: true, onDeactivate: onClose }}
    >
      <div className="modal-overlay" onClick={onClose}>
        <div
          className="modal-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Subtasks Checklist"
          onClick={e => e.stopPropagation()}
        >
        <div className="modal-sheet-header">
          <div>
            <span style={{ fontSize: 'var(--text-caption)', color: 'var(--apple-blue)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Checklist ({completedCount}/{subtasks.length})
            </span>
            <h3 style={{ fontSize: 'var(--text-headline)', fontWeight: '600', color: 'var(--label-primary)', marginTop: '2px' }}>
              {task.title}
            </h3>
          </div>
          <button onClick={onClose} style={{ color: 'var(--label-tertiary)', padding: 'var(--space-1)' }} aria-label="Close">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className="modal-sheet-body">

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
            {subtasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 'var(--space-6) 0', color: 'var(--label-secondary)', fontSize: 'var(--text-subheadline)' }}>
                No subtasks added yet. Add items below.
              </div>
            ) : (
              subtasks.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onToggleSubtask(task.id, st.id)}
                  aria-pressed={Boolean(st.completed)}
                  style={{
                    width: '100%',
                    border: 'none',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-3) var(--space-4)',
                    backgroundColor: 'var(--system-fill)',
                    borderRadius: 'var(--radius-control)',
                    cursor: 'pointer'
                  }}
                >
                  <div className={`completion-check-ring ${st.completed ? 'checked' : ''}`} aria-hidden="true">
                    {st.completed && <Check size={12} strokeWidth={3} />}
                  </div>
                  <span style={{
                    fontSize: 'var(--text-subheadline)',
                    color: st.completed ? 'var(--label-tertiary)' : 'var(--label-primary)',
                    textDecoration: st.completed ? 'line-through' : 'none'
                  }}>
                    {st.title}
                  </span>
                </button>
              ))
            )}
          </div>

          <form onSubmit={handleAdd} style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <input
              type="text"
              placeholder="Add checklist item..."
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn-primary" style={{ padding: 'var(--space-2) var(--space-3)' }}>
              <Plus size={16} strokeWidth={2.2} />
              <span>Add</span>
            </button>
          </form>
        </div>

        <div className="modal-sheet-footer">
          <button className="btn-primary" onClick={onClose} style={{ padding: 'var(--space-2) var(--space-4)' }}>
            Done
          </button>
        </div>
      </div>
    </div>
    </FocusTrap>
  );
}
