/* ==========================================================================
   StoryViewerModal — Full-screen Instagram-style Story Viewer + Quick Reply
   ========================================================================== */
import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Send, X } from 'lucide-react';
import Avatar from '../common/Avatar';
import { useAppStore } from '../../hooks/useAppStore';
import { useToast } from '../../hooks/useToast';
import { apiSendMessage, apiStartDirectChat } from '../../services/api';
import { formatTimeShort } from '../../utils/formatters';

export default function StoryViewerModal() {
  const {
    user,
    stories,
    storyViewerIndex,
    setStoryViewerIndex,
    markStorySeen,
    openProfileModal,
    refreshMatches,
    schools,
  } = useAppStore();
  const { toast } = useToast();

  const [replyText, setReplyText] = useState('');
  const [progress, setProgress] = useState(0);

  const story = storyViewerIndex !== null ? stories[storyViewerIndex] : null;

  useEffect(() => {
    if (!story) return;
    markStorySeen(story.id);
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          if (storyViewerIndex < stories.length - 1) {
            setStoryViewerIndex(storyViewerIndex + 1);
          } else {
            setStoryViewerIndex(null);
          }
          return 0;
        }
        return p + 2;
      });
    }, 120);
    return () => clearInterval(interval);
  }, [story?.id, storyViewerIndex, stories.length]);

  if (!story) return null;

  const goPrev = () => {
    if (storyViewerIndex > 0) setStoryViewerIndex(storyViewerIndex - 1);
  };
  const goNext = () => {
    if (storyViewerIndex < stories.length - 1) setStoryViewerIndex(storyViewerIndex + 1);
    else setStoryViewerIndex(null);
  };

  const handleReply = async (e) => {
    e.preventDefault();
    const txt = replyText.trim();
    if (!txt || story.user_id === user?.id) return;
    try {
      const res = await apiStartDirectChat(user.id, story.user_id);
      await apiSendMessage(user.id, res.match_id, `💬 Trả lời Story: ${txt}`);
      await refreshMatches(user.id, schools, false);
      setReplyText('');
      toast(`Đã gửi phản hồi tới ${story.author?.display_name}!`, 'ok');
    } catch (err) {
      toast(err.message || 'Không gửi được phản hồi.', 'bad');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setStoryViewerIndex(null);
      }}
    >
      <div
        className="modal-sheet"
        style={{
          padding: 0,
          overflow: 'hidden',
          maxWidth: 410,
          height: 'min(82dvh, 680px)',
          background: '#111019',
          color: '#fff',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Top Progress Bars */}
        <div className="photo-bars" style={{ top: 12 }}>
          {stories.map((s, idx) => (
            <div key={s.id} className="photo-bar" style={{ overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  background: '#fff',
                  width:
                    idx < storyViewerIndex
                      ? '100%'
                      : idx === storyViewerIndex
                        ? `${progress}%`
                        : '0%',
                  transition: idx === storyViewerIndex ? 'width 0.12s linear' : 'none',
                }}
              />
            </div>
          ))}
        </div>

        {/* Author Bar */}
        <div
          style={{
            position: 'absolute',
            top: 24,
            left: 14,
            right: 14,
            zIndex: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Avatar
            profile={story.author}
            size={36}
            onClick={() => {
              setStoryViewerIndex(null);
              openProfileModal(story.author);
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="font-bold text-sm truncate">{story.author?.display_name}</div>
            <div className="text-xs" style={{ opacity: 0.78 }}>
              {formatTimeShort(story.created_at)}
            </div>
          </div>
          <button
            type="button"
            className="glass-pill"
            style={{ padding: 7 }}
            onClick={() => setStoryViewerIndex(null)}
            aria-label="Đóng story"
          >
            <X size={16} />
          </button>
        </div>

        {/* Story Media */}
        <img
          src={story.media_url}
          alt={story.caption || 'Story'}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />

        {/* Prev / Next Controls */}
        {storyViewerIndex > 0 && (
          <button
            type="button"
            className="glass-pill"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', padding: 8, zIndex: 8 }}
            onClick={goPrev}
            aria-label="Story trước"
          >
            <ChevronLeft size={18} />
          </button>
        )}
        <button
          type="button"
          className="glass-pill"
          style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', padding: 8, zIndex: 8 }}
          onClick={goNext}
          aria-label="Story tiếp"
        >
          <ChevronRight size={18} />
        </button>

        {/* Bottom Caption + Quick Reply */}
        <div
          style={{
            position: 'absolute',
            inset: 'auto 0 0 0',
            padding: '50px 14px 16px',
            background: 'linear-gradient(to top, rgba(10,9,18,0.92), transparent)',
            zIndex: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {story.caption && (
            <p style={{ fontSize: 14, fontWeight: 600, textShadow: '0 2px 8px rgba(0,0,0,0.6)' }}>
              {story.caption}
            </p>
          )}
          {story.user_id !== user?.id && (
            <form onSubmit={handleReply} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                className="input"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Nhắn cho ${story.author?.display_name}...`}
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  borderColor: 'rgba(255,255,255,0.28)',
                  color: '#fff',
                  borderRadius: 'var(--r-full)',
                  padding: '9px 14px',
                }}
              />
              <button
                type="button"
                className="glass-pill"
                style={{ padding: 10 }}
                onClick={async () => {
                  const res = await apiStartDirectChat(user.id, story.user_id);
                  await apiSendMessage(user.id, res.match_id, '💜 Đã thả tim Story của bạn!');
                  await refreshMatches(user.id, schools, false);
                  toast(`Đã thả tim Story của ${story.author?.display_name}! 💜`, 'ok');
                }}
                aria-label="Thả tim story"
              >
                <Heart size={18} fill="#f43f75" color="#f43f75" />
              </button>
              <button
                type="submit"
                className="icon-circle primary"
                aria-label="Gửi phản hồi"
              >
                <Send size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
