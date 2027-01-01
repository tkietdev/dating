/* ==========================================================================
   ChatOptionsModal — Report, Unmatch, or Block Active Conversation Partner
   ========================================================================== */
import React from 'react';
import { Ban, Flag, HeartCrack, X } from 'lucide-react';

export default function ChatOptionsModal({ match, onClose, onReport, onUnmatch, onBlock }) {
  if (!match) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 360, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <h3 style={{ fontSize: 17, fontWeight: 800 }}>{match.display_name || 'Tùy chọn'}</h3>
          <button type="button" className="icon-circle" style={{ width: 32, height: 32 }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <button type="button" className="btn btn-ghost btn-full" onClick={onReport}>
          <Flag size={16} />
          <span>Báo cáo người dùng này</span>
        </button>

        <button type="button" className="btn btn-danger btn-full" onClick={onUnmatch}>
          <HeartCrack size={16} />
          <span>Hủy tương hợp (Unmatch)</span>
        </button>

        <button type="button" className="btn btn-danger btn-full" onClick={onBlock}>
          <Ban size={16} />
          <span>Chặn người dùng này</span>
        </button>

        <button type="button" className="btn btn-soft btn-full" onClick={onClose}>
          Đóng
        </button>
      </div>
    </div>
  );
}
