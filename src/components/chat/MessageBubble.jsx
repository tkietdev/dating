/* ==========================================================================
   MessageBubble — Renders Text, Stickers, GIF Cards, Custom GIFs & Quotes
   ========================================================================== */
import React from 'react';
import { Reply, Trash2 } from 'lucide-react';
import { GIF_CARDS, STICKERS } from '../../utils/constants';
import { formatMessagePreview, formatTimeShort, isSafeUrl } from '../../utils/formatters';

function RichContent({ text }) {
  const s = String(text || '');
  const sm = s.match(/^\[STICKER:([a-z0-9_-]+)\]$/i);
  if (sm) {
    const stk = STICKERS.find((x) => x.id === sm[1]);
    if (stk) {
      return (
        <div style={{ textAlign: 'center', padding: '4px 8px' }}>
          <div style={{ fontSize: 42, lineHeight: 1.1 }}>{stk.emoji}</div>
          <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{stk.label}</div>
        </div>
      );
    }
  }
  const gm = s.match(/^\[GIFCARD:([a-z0-9_-]+)\]$/i);
  if (gm) {
    const gc = GIF_CARDS.find((x) => x.id === gm[1]);
    if (gc) {
      return (
        <div className="gif-card-box" style={{ background: gc.bg, minWidth: 150 }}>
          <span style={{ fontSize: 30 }}>{gc.emoji}</span>
          <span>{gc.title}</span>
        </div>
      );
    }
  }
  const um = s.match(/^\[GIF:(https:\/\/[^\s"'<>]+)\]$/i);
  if (um && isSafeUrl(um[1])) {
    return (
      <img
        src={um[1]}
        alt="GIF"
        loading="lazy"
        referrerPolicy="no-referrer"
        style={{ maxWidth: 220, borderRadius: 12 }}
      />
    );
  }
  return <div>{s}</div>;
}

export default function MessageBubble({
  idAttr,
  mine,
  content,
  createdAt,
  isAnon,
  quoteName,
  quoteContent,
  onJumpQuote,
  onReply,
  onDelete,
  highlighted,
}) {
  return (
    <div id={idAttr} className={`msg-bubble ${mine ? 'mine' : 'theirs'} ${highlighted ? 'highlight' : ''}`}>
      {quoteContent && (
        <button type="button" className="msg-quote" onClick={onJumpQuote}>
          <span style={{ fontWeight: 800 }}>{quoteName || 'Sinh viên'}</span>
          <span className="truncate" style={{ maxWidth: 210, opacity: 0.85 }}>
            {formatMessagePreview(quoteContent)}
          </span>
        </button>
      )}

      <RichContent text={content} />

      <div className="msg-footer">
        {mine && isAnon && <span>🎭 Ẩn danh •</span>}
        <span>{formatTimeShort(createdAt)}</span>
        {onReply && (
          <button
            type="button"
            onClick={onReply}
            title="Trả lời"
            style={{ color: 'inherit', display: 'inline-flex' }}
          >
            <Reply size={13} />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            title="Xóa tin nhắn"
            style={{ color: 'inherit', display: 'inline-flex' }}
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
    </div>
  );
}
