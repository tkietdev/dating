/* ==========================================================================
   PostCard — Instagram-style Dating Social Post with Double-tap Like,
   Comment, Share, Save & Author Quick Profile
   ========================================================================== */
import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import VerifiedBadge from '../common/VerifiedBadge';
import { useAppStore } from '../../hooks/useAppStore';
import { useToast } from '../../hooks/useToast';
import { formatPresence, formatTimeShort } from '../../utils/formatters';

export default function PostCard({ post }) {
  const {
    user,
    togglePostLike,
    togglePostSave,
    deletePost,
    setCommentsPostId,
    openProfileModal,
    openDirectChatWith,
  } = useAppStore();
  const { toast } = useToast();

  const [bursting, setBursting] = useState(false);
  const lastTapRef = useRef(0);

  const isLiked = (post.likes || []).includes(user?.id);
  const isSaved = (post.saved_by || []).includes(user?.id);
  const isMine = post.user_id === user?.id;
  const presence = formatPresence(post.author?.last_seen);

  const handleMediaTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      if (!isLiked) togglePostLike(post.id);
      setBursting(true);
      setTimeout(() => setBursting(false), 740);
    }
    lastTapRef.current = now;
  };

  const handleShare = async () => {
    const shareText = `${post.author?.display_name || 'Sinh viên'} trên VibeDate: "${post.caption}"`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'VibeDate', text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        toast('Đã sao chép liên kết bài viết để chia sẻ! 🔗', 'ok');
      } else {
        toast('Đã sẵn sàng chia sẻ bài viết!', 'ok');
      }
    } catch {}
  };

  return (
    <article className="post-card">
      {/* Author Header */}
      <header className="post-header">
        <Avatar
          profile={post.author}
          size={40}
          ring
          online={presence.online}
          onClick={() => openProfileModal(post.author)}
        />
        <button
          type="button"
          className="post-author-info"
          onClick={() => openProfileModal(post.author)}
        >
          <div className="post-author-name">
            <span className="truncate">{post.author?.display_name || 'Sinh viên'}</span>
            {post.author?.verified !== false && <VerifiedBadge size={15} />}
          </div>
          <div className="post-author-sub">
            {post.location || post.author?.city || 'Huế & Đà Nẵng'} • {formatTimeShort(post.created_at)}
          </div>
        </button>

        {isMine ? (
          <button
            type="button"
            className="icon-circle"
            style={{ width: 34, height: 34 }}
            title="Xóa bài viết"
            onClick={() => {
              if (confirm('Bạn muốn xóa bài viết này?')) deletePost(post.id);
            }}
          >
            <Trash2 size={15} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => openDirectChatWith(post.author)}
          >
            Nhắn tin
          </button>
        )}
      </header>

      {/* Media (Photo or Video) */}
      <div className="post-media-wrap" onClick={handleMediaTap}>
        {post.media_type === 'video' ? (
          <video src={post.media_url} controls playsInline muted loop />
        ) : (
          <img src={post.media_url} alt={post.caption || 'Khoảnh khắc VibeDate'} loading="lazy" />
        )}

        {post.vibe && (
          <div className="post-vibe-tag">
            <Sparkles size={12} />
            <span>{post.vibe}</span>
          </div>
        )}

        {bursting && (
          <div className="post-heart-burst">
            <Heart size={84} fill="#f43f75" color="#fff" strokeWidth={1.5} />
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="post-actions">
        <div className="post-actions-left">
          <button
            type="button"
            className={`post-action-btn ${isLiked ? 'liked' : ''}`}
            onClick={() => togglePostLike(post.id)}
            aria-label="Thích bài viết"
          >
            <Heart size={22} fill={isLiked ? 'currentColor' : 'none'} />
            <span>{(post.likes || []).length}</span>
          </button>

          <button
            type="button"
            className="post-action-btn"
            onClick={() => setCommentsPostId(post.id)}
            aria-label="Bình luận"
          >
            <MessageCircle size={22} />
            <span>{(post.comments || []).length}</span>
          </button>

          <button
            type="button"
            className="post-action-btn"
            onClick={handleShare}
            aria-label="Chia sẻ"
          >
            <Send size={20} />
          </button>
        </div>

        <button
          type="button"
          className={`post-action-btn ${isSaved ? 'saved' : ''}`}
          onClick={() => {
            togglePostSave(post.id);
            toast(isSaved ? 'Đã bỏ lưu bài viết.' : 'Đã lưu vào mục Đã lưu trên Hồ sơ! 🔖', 'ok');
          }}
          aria-label="Lưu bài viết"
        >
          <Bookmark size={21} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Caption, Tags & Comments Trigger */}
      <div className="post-body">
        <p className="post-caption">
          <strong>{post.author?.display_name || 'Sinh viên'}</strong>
          {post.caption}
        </p>

        {Array.isArray(post.tags) && post.tags.length > 0 && (
          <div className="post-tags">
            {post.tags.map((tag) => (
              <span key={tag} className="post-tag">
                {tag.startsWith('#') ? tag : `#${tag}`}
              </span>
            ))}
          </div>
        )}

        {post.author?.school_name && (
          <div className="text-xs text-muted" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={12} />
            <span>{post.author.school_name}</span>
          </div>
        )}

        <button
          type="button"
          className="post-comments-trigger"
          onClick={() => setCommentsPostId(post.id)}
        >
          {(post.comments || []).length > 0
            ? `Xem tất cả ${post.comments.length} bình luận`
            : 'Viết bình luận đầu tiên...'}
        </button>
      </div>
    </article>
  );
}
