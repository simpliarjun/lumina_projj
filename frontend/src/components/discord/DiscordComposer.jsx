import React, { useState, useRef } from 'react';
import { PlusCircle, Sparkles, SendHorizontal, X } from 'lucide-react';

export default function DiscordComposer({
  channelSlug = 'today-schedule',
  placeholder,
  value,
  onChange,
  onSubmit,
  onOpenModal,
  onPrioritize,
  replyTo,
  onCancelReply,
}) {
  const [internalText, setInternalText] = useState('');
  const textareaRef = useRef(null);

  const isControlled = typeof value === 'string';
  const text = isControlled ? value : internalText;
  const setText = (nextVal) => {
    if (!isControlled) setInternalText(nextVal);
    if (onChange) onChange(nextVal);
  };

  const effectivePlaceholder = placeholder || `Message #${channelSlug} (or press Enter to create task)`;

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (onSubmit) {
      onSubmit(trimmed);
    }
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setText(val);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 144)}px`;
    }
  };

  return (
    <div className="discord-composer-wrap">
      {replyTo && (
        <div className="discord-reply-bar">
          <span className="discord-reply-text">
            Focusing on <span className="discord-reply-target">{replyTo}</span>
          </span>
          <button
            type="button"
            className="discord-reply-cancel"
            onClick={() => onCancelReply && onCancelReply()}
            aria-label="Cancel reply"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="discord-composer">
        {onOpenModal && (
          <button
            type="button"
            className="discord-composer-icon-btn"
            onClick={onOpenModal}
            title="Open Full Task Form"
            aria-label="Open Full Task Form"
          >
            <PlusCircle size={20} aria-hidden="true" />
          </button>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          className="discord-composer-textarea"
          placeholder={effectivePlaceholder}
          aria-label={effectivePlaceholder}
          value={text}
          onChange={handleInputChange}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />

        <div className="discord-composer-right-actions">
          {onPrioritize && (
            <button
              type="button"
              className="discord-composer-icon-btn"
              onClick={onPrioritize}
              title="Run CPL Prioritize"
              aria-label="Run CPL Prioritize"
            >
              <Sparkles size={18} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className={`discord-composer-icon-btn discord-send-btn ${text.trim() ? 'active' : ''}`}
            onClick={handleSend}
            disabled={!text.trim()}
            title="Send Message"
            aria-label="Send Message"
          >
            <SendHorizontal size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
