import React from 'react';

export default function DiscordEmbed({
  title,
  description,
  fields = [],
  color = 'var(--discord-blurple)',
  footer
}) {
  return (
    <div className="discord-embed" style={{ borderLeftColor: color }}>
      {title && <div className="discord-embed-title">{title}</div>}
      {description && <div className="discord-embed-desc">{description}</div>}

      {fields && fields.length > 0 && (
        <div className="discord-embed-fields">
          {fields.map((f, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="discord-embed-field-label">{f.name || f.label}</span>
              <span className="discord-embed-field-val">{f.value}</span>
            </div>
          ))}
        </div>
      )}

      {footer && (
        <div style={{ fontSize: 11, color: 'var(--discord-text-muted)', marginTop: 4 }}>
          {footer}
        </div>
      )}
    </div>
  );
}
