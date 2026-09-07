import React, { useState } from 'react';
import { X, Check, Plus } from 'lucide-react';

export default function SubtasksModal({ isOpen, onClose, task, onToggleSubtask, onAddSubtask }) {
  const [newTitle, setNewTitle] = useState('');

  if (!isOpen || !task) return null;
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const completedCount = subtasks.filter(s => s.completed).length;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddSubtask(task.id, newTitle.trim());
    setNewTitle('');
  };

  return (
    <div className="modal-overlay animate-fade-in" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: '440px' }}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title" style={{ fontSize: '16px' }}>{task.title}</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Subtasks: {completedCount} of {subtasks.length} completed
            </span>
          </div>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>

        {/* Subtask list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
          {subtasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No subtasks defined yet. Add one below!
            </div>
          ) : (
            subtasks.map((st) => (
              <div
                key={st.id}
                onClick={() => onToggleSubtask(task.id, st.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  transition: 'background 0.2s'
                }}
              >
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '6px',
                  border: st.completed ? 'none' : '2px solid var(--border-light)',
                  background: st.completed ? 'var(--accent-coral)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  flexShrink: 0
                }}>
                  {st.completed && <Check size={13} strokeWidth={3} />}
                </div>

                <span style={{
                  fontSize: '14px',
                  color: st.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                  textDecoration: st.completed ? 'line-through' : 'none',
                  flex: 1
                }}>
                  {st.title}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Add Subtask input */}
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '8px' }}>
          <input 
            type="text" 
            placeholder="Add new subtask step..." 
            value={newTitle} 
            onChange={e => setNewTitle(e.target.value)}
            style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
          />
          <button type="submit" className="btn-primary" style={{ padding: '8px 14px', fontSize: '13px' }}>
            <Plus size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}
