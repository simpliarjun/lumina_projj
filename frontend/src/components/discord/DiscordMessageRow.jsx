import React, { useState } from 'react';
import {
  Check,
  RotateCcw,
  Edit3,
  Trash2,
  ListTree,
  Reply,
  Square,
  CheckSquare,
} from 'lucide-react';
import DiscordEmbed from './DiscordEmbed';

export default function DiscordMessageRow({
  id,
  author = { name: 'Lumina', isApp: false },
  timestamp = 'Today',
  content = '',
  isTask = false,
  isCompleted = false,
  priority,
  energyCost,
  tags = [],
  subtasksCount = 0,
  embed,
  replyTo,
  onToggleComplete,
  onEdit,
  onDelete,
  onOpenSubtasks,
  onReply,
  onContextMenu,
  children,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(content);

  const authorName = author?.name || 'Lumina';
  const avatarChar = authorName.charAt(0).toUpperCase();

  const startEditing = () => {
    setEditValue(content);
    setIsEditing(true);
  };

  const handleSave = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== content && onEdit) {
      onEdit(id, trimmed);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(content);
    setIsEditing(false);
  };

  return (
    <article
      className={`discord-message-row ${isCompleted ? 'is-completed' : ''}`}
      onContextMenu={(e) => {
        if (onContextMenu) {
          e.preventDefault();
          onContextMenu(e);
        }
      }}
    >
      <div className="discord-message-avatar" aria-hidden="true">
        <span className="discord-avatar-placeholder">{avatarChar}</span>
      </div>

      <div className="discord-message-content">
        <div className="discord-message-header">
          <span className="discord-message-author">{authorName}</span>
          {author?.isApp && <span className="discord-app-badge">APP</span>}
          <span className="discord-message-timestamp">{timestamp}</span>
          {priority && (
            <span className={`discord-priority-badge priority-${priority.toLowerCase()}`}>
              {priority}
            </span>
          )}
          {typeof energyCost === 'number' && (
            <span className="discord-message-timestamp">[{energyCost} pts]</span>
          )}
        </div>

        {replyTo && (
          <div className="discord-reply-text" style={{ fontSize: 12 }}>
            Replying to <span className="discord-reply-target">{replyTo}</span>
          </div>
        )}

        {isEditing ? (
          <div className="discord-message-edit-box">
            <textarea
              className="discord-edit-input"
              rows={2}
              value={editValue}
              aria-label="Edit message content"
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSave();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  handleCancel();
                }
              }}
              autoFocus
            />
            <div className="discord-edit-hints">
              <span>escape to</span>
              <button type="button" onClick={handleCancel}>
                cancel
              </button>
              <span>| enter to</span>
              <button type="button" onClick={handleSave}>
                save
              </button>
            </div>
          </div>
        ) : (
          <div className="discord-message-body">
            {isTask && (
              <button
                type="button"
                className="discord-task-checkbox"
                title={isCompleted ? 'Mark as active' : 'Mark as completed'}
                aria-label={isCompleted ? 'Mark task as active' : 'Mark task as completed'}
                aria-pressed={isCompleted}
                onClick={() => onToggleComplete && onToggleComplete(id)}
              >
                {isCompleted ? (
                  <CheckSquare size={18} className="text-status-online" aria-hidden="true" />
                ) : (
                  <Square size={18} aria-hidden="true" />
                )}
              </button>
            )}
            <span className={isCompleted ? 'text-strikethrough' : ''}>{content}</span>
          </div>
        )}

        {(tags.length > 0 || subtasksCount > 0) && (
          <div className="discord-tags-row">
            {tags.map((tag) => (
              <span key={tag} className="discord-tag-pill">
                #{tag}
              </span>
            ))}
            {subtasksCount > 0 && onOpenSubtasks && (
              <button
                type="button"
                className="discord-tag-pill"
                onClick={() => onOpenSubtasks(id)}
              >
                <ListTree size={12} aria-hidden="true" />
                <span>{subtasksCount} subtasks</span>
              </button>
            )}
          </div>
        )}

        {embed && <DiscordEmbed {...embed} />}
        {children}
      </div>

      {!isEditing && (
        <div className="discord-hover-actions" role="toolbar" aria-label="Task actions">
          {isTask && onToggleComplete && (
            <button
              type="button"
              className="discord-action-btn"
              title={isCompleted ? 'Reopen task' : 'Complete task'}
              aria-label={isCompleted ? 'Reopen task' : 'Complete task'}
              onClick={() => onToggleComplete(id)}
            >
              {isCompleted ? <RotateCcw size={15} aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
            </button>
          )}
          {onReply && (
            <button
              type="button"
              className="discord-action-btn"
              title="Reply / Focus block"
              aria-label="Reply or set focus block"
              onClick={() => onReply(id)}
            >
              <Reply size={15} aria-hidden="true" />
            </button>
          )}
          {onOpenSubtasks && (
            <button
              type="button"
              className="discord-action-btn"
              title="View subtasks"
              aria-label="View subtasks"
              onClick={() => onOpenSubtasks(id)}
            >
              <ListTree size={15} aria-hidden="true" />
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              className="discord-action-btn"
              title="Edit task"
              aria-label="Edit task"
              onClick={startEditing}
            >
              <Edit3 size={15} aria-hidden="true" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="discord-action-btn action-danger"
              title="Delete task"
              aria-label="Delete task"
              onClick={() => onDelete(id)}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
