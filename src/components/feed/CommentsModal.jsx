/* ==========================================================================
   CommentsModal — View & Add Comments on a Feed Post
   ========================================================================== */
import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import Avatar from '../common/Avatar';
import { useAppStore } from '../../hooks/useAppStore';
import { formatTimeShort } from '../../utils/formatters';

export default function CommentsModal() {
  const { posts, commentsPostId, setCommentsPostId, addPostComment, openProfileModal } = useAppStore();
  const [text, setText] = useState('');

  const post = commentsPostId ? posts.find((p) => p.id === commentsPostId) : null;
  if (!post) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    await addPostComment(post.id, text);
    setText('');
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCommentsPostId(null);
      }}
    >
      <div className="modal-sheet" style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '80dvh' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 17, fontWeight: 800 }}>
            Bình luận ({(post.comments || []).length})
          </h3>
          <button type="button" className="icon-circle" style={{ width: 32, height: 32 }} onClick={() => setCommentsPostId(null)}>
            <X size={16} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 360 }}>
          {(!post.comments || !post.comments.length) && (
            <p className="text-muted text-sm" style={{ textAlign: 'center', padding: '24px 0' }}>
              Chưa có bình luận nào. Hãy mở lời đầu tiên nhé!
            </p>
          )}
          {(post.comments || []).map((c) => (
            <div key={c.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <Avatar
                profile={c.author}
                size={34}
                onClick={() => {
                  setCommentsPostId(null);
                  openProfileModal(c.author);
                }}
              />
              <div
                style={{
                  flex: 1,
                  background: 'var(--bg)',
                  padding: '9px 12px',
                  borderRadius: 'var(--r-md)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                  <span className="font-bold text-sm">{c.author?.display_name || 'Sinh viên'}</span>
                  <span className="text-xs text-muted">{formatTimeShort(c.created_at)}</span>
                </div>
                <p className="text-sm">{c.content}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
          <input
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            placeholder="Viết bình luận thân thiện..."
            style={{ borderRadius: 'var(--r-full)' }}
          />
          <button type="submit" className="icon-circle primary" aria-label="Gửi bình luận">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
