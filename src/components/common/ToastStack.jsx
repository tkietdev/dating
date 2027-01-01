import React from 'react';
import { useToast } from '../../hooks/useToast';

export default function ToastStack() {
  const { toasts } = useToast();
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.type}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
