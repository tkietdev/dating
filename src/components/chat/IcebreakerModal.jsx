/* ==========================================================================
   IcebreakerModal — Mini Game Phá Băng ("Thật hay Thách" & "Chọn 1 trong 2")
   ========================================================================== */
import React, { useState } from 'react';
import { Flame, Gamepad2, Scale, Shuffle, Sparkles, X } from 'lucide-react';
import {
  ICEBREAKER_GAMES,
  encodeGameMessage,
  pickRandomGame,
} from '../../utils/icebreakers';

const TABS = [
  { id: 'truth', label: 'Thật', icon: Sparkles },
  { id: 'dare', label: 'Thách', icon: Flame },
  { id: 'wyr', label: 'Chọn 1 trong 2', icon: Scale },
];

export default function IcebreakerModal({ open, partnerName, onClose, onSendGame }) {
  const [tab, setTab] = useState('truth');

  if (!open) return null;

  const list = ICEBREAKER_GAMES[tab] || [];

  const sendRandom = () => {
    const picked = pickRandomGame(tab);
    onSendGame(encodeGameMessage(tab, picked.id));
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{ padding: 14, zIndex: 250 }}
    >
      <div
        className="modal-card"
        style={{
          width: 'min(94vw, 440px)',
          maxHeight: '84dvh',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          padding: 18,
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              className="brand-logo"
              style={{
                width: 34,
                height: 34,
                background: 'linear-gradient(135deg, #6c47ff, #ec4899)',
              }}
            >
              <Gamepad2 size={17} />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Phá băng cùng {partnerName || 'bạn mới'}</h3>
              <p className="text-xs text-muted" style={{ margin: 0 }}>
                Chọn 1 câu hỏi hoặc bấm Ngẫu nhiên để đỡ bí chuyện
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-circle"
            style={{ width: 32, height: 32 }}
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={15} />
          </button>
        </div>

        {/* Game Type Tabs */}
        <div className="segmented-control">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`segmented-btn ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
              style={{ fontSize: 12.5, padding: '7px 8px' }}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Random Quick Send */}
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={sendRandom}
          style={{ width: '100%', padding: '10px 14px' }}
        >
          <Shuffle size={15} />
          <span>
            Gửi ngẫu nhiên 1 câu{' '}
            {tab === 'truth' ? 'Thật' : tab === 'dare' ? 'Thách' : 'Chọn 1 trong 2'}
          </span>
        </button>

        {/* Prompt List */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingRight: 2,
          }}
        >
          {list.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSendGame(encodeGameMessage(tab, item.id));
                onClose();
              }}
              className="card card-compact"
              style={{
                padding: '11px 13px',
                textAlign: 'left',
                cursor: 'pointer',
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                transition: 'border-color 0.15s, transform 0.1s',
              }}
            >
              {tab === 'wyr' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                    ⚖️ Chọn 1 trong 2
                  </div>
                  <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                    A: {item.a}
                  </div>
                  <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                    B: {item.b}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span
                    className="text-xs font-bold"
                    style={{ color: tab === 'dare' ? '#ef4444' : 'var(--primary)' }}
                  >
                    {tab === 'dare' ? '🔥 Thách' : '✨ Thật'}
                  </span>
                  <span className="text-sm" style={{ color: 'var(--text)', lineHeight: 1.45 }}>
                    {item.text}
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
