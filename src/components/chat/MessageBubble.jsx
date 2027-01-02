/* ==========================================================================
   MessageBubble — Renders Text, Stickers, GIF Cards, Custom GIFs & Quotes
   ========================================================================== */
import React from 'react';
import { Reply, Trash2 } from 'lucide-react';
import { GIF_CARDS, STICKERS } from '../../utils/constants';
import { formatMessagePreview, formatTimeShort, isSafeUrl } from '../../utils/formatters';
import { parseGameMessage } from '../../utils/icebreakers';

function RichContent({ text, mine, onAnswerGame, onReply }) {
  const s = String(text || '');
  const game = parseGameMessage(s);
  if (game) {
    const { type, item } = game;
    const isDare = type === 'dare';
    const isWyr = type === 'wyr';
    const badgeText = isWyr ? '⚖️ CHỌN 1 TRONG 2' : isDare ? '🔥 THÁCH' : '✨ THẬT';
    const badgeBg = isWyr
      ? 'rgba(14,165,233,0.22)'
      : isDare
        ? 'rgba(239,68,68,0.22)'
        : 'rgba(108,71,255,0.2)';
    const badgeColor = mine
      ? '#ffffff'
      : isWyr
        ? '#0284c7'
        : isDare
          ? '#dc2626'
          : 'var(--primary)';

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 205, maxWidth: 260, padding: '2px 0' }}>
        <span
          style={{
            alignSelf: 'flex-start',
            fontSize: 10.5,
            fontWeight: 900,
            letterSpacing: '0.05em',
            padding: '3px 8px',
            borderRadius: 999,
            background: mine ? 'rgba(255,255,255,0.22)' : badgeBg,
            color: badgeColor,
          }}
        >
          {badgeText}
        </span>

        {isWyr ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[item.a, item.b].map((opt, idx) => (
              <button
                key={opt}
                type="button"
                onClick={() => onAnswerGame && onAnswerGame(`Mình chọn: ${opt}!`)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: 10,
                  border: mine ? '1px solid rgba(255,255,255,0.38)' : '1px solid var(--border)',
                  background: mine ? 'rgba(255,255,255,0.16)' : 'var(--bg)',
                  color: mine ? '#ffffff' : 'var(--text)',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: onAnswerGame ? 'pointer' : 'default',
                }}
              >
                {idx === 0 ? 'A. ' : 'B. '}
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.45 }}>{item.text}</div>
            {!mine && onReply && (
              <button
                type="button"
                onClick={onReply}
                style={{
                  alignSelf: 'flex-start',
                  padding: '5px 11px',
                  borderRadius: 999,
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--primary)',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ↩ Trả lời ngay
              </button>
            )}
          </>
        )}
      </div>
    );
  }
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
  onAnswerGame,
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

      <RichContent text={content} mine={mine} onAnswerGame={onAnswerGame} onReply={onReply} />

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
