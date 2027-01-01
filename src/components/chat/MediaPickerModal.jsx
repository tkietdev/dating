/* ==========================================================================
   MediaPickerModal — Emoji, Sticker & GIF Picker for DM & Global Chat
   ========================================================================== */
import React, { useState } from 'react';
import { X } from 'lucide-react';
import { EMOJI_LIST, GIF_CARDS, STICKERS } from '../../utils/constants';
import { isSafeUrl } from '../../utils/formatters';
import { useToast } from '../../hooks/useToast';

export default function MediaPickerModal({ open, onClose, onPickEmoji, onSendRich }) {
  const { toast } = useToast();
  const [tab, setTab] = useState('emoji');
  const [gifUrl, setGifUrl] = useState('');

  if (!open) return null;

  const submitGif = (e) => {
    e.preventDefault();
    const url = gifUrl.trim();
    if (!isSafeUrl(url)) return toast('Vui lòng dán link https:// hợp lệ.', 'bad');
    setGifUrl('');
    onSendRich(`[GIF:${url}]`);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 420 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8 }}>
          <div className="chips" style={{ gap: 6 }}>
            {[
              ['emoji', '😊 Emoji'],
              ['sticker', '🎨 Sticker'],
              ['gif', '✨ GIF'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${tab === id ? 'active' : ''}`}
                style={{ padding: '6px 12px', fontSize: 12.5 }}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="icon-circle" style={{ width: 32, height: 32 }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {tab === 'emoji' && (
          <div className="emoji-grid">
            {EMOJI_LIST.map((em) => (
              <button
                key={em}
                type="button"
                className="emoji-btn"
                onClick={() => {
                  onPickEmoji(em);
                  onClose();
                }}
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {tab === 'sticker' && (
          <div className="sticker-grid">
            {STICKERS.map((s) => (
              <button
                key={s.id}
                type="button"
                className="sticker-card"
                onClick={() => {
                  onSendRich(`[STICKER:${s.id}]`);
                  onClose();
                }}
              >
                <span style={{ fontSize: 32 }}>{s.emoji}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        )}

        {tab === 'gif' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2">
              {GIF_CARDS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="gif-card-box"
                  style={{ background: g.bg }}
                  onClick={() => {
                    onSendRich(`[GIFCARD:${g.id}]`);
                    onClose();
                  }}
                >
                  <span style={{ fontSize: 28 }}>{g.emoji}</span>
                  <span>{g.title}</span>
                </button>
              ))}
            </div>
            <form onSubmit={submitGif} style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                type="url"
                value={gifUrl}
                onChange={(e) => setGifUrl(e.target.value)}
                placeholder="Dán link ảnh .gif (https://...)"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Gửi
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
