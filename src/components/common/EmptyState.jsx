import React from 'react';

export default function EmptyState({ icon, title, description, actionLabel, onAction }) {
  return (
    <div className="card empty-state">
      {icon && <div className="empty-icon-box">{icon}</div>}
      <h3 style={{ fontSize: 17, fontWeight: 800 }}>{title}</h3>
      {description && (
        <p className="text-secondary text-sm" style={{ maxWidth: 320 }}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-soft btn-sm" onClick={onAction} style={{ marginTop: 6 }}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
