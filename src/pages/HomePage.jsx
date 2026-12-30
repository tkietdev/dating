/* ==========================================================================
   HomePage — Instagram-Inspired Social Feed for Dating
   Stories Bar + Quick Composer + City/Vibe Filter + Interactive Post Cards
   ========================================================================== */
import React, { useMemo, useState } from 'react';
import { ImagePlus, Sparkles } from 'lucide-react';
import Avatar from '../components/common/Avatar';
import EmptyState from '../components/common/EmptyState';
import StoriesBar from '../components/feed/StoriesBar';
import PostCard from '../components/feed/PostCard';
import { useAppStore } from '../hooks/useAppStore';

export default function HomePage() {
  const { profile, posts, cityFilter, setShowCreatePost } = useAppStore();
  const [feedScope, setFeedScope] = useState('all'); // all | hue | dn

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      const loc = `${p.location || ''} ${p.author?.city || ''}`.toLowerCase();
      if (feedScope === 'hue' || (feedScope === 'all' && cityFilter === 'Huế')) {
        return loc.includes('huế') || loc.includes('hue');
      }
      if (feedScope === 'dn' || (feedScope === 'all' && cityFilter === 'Đà Nẵng')) {
        return loc.includes('đà nẵng') || loc.includes('da nang');
      }
      return true;
    });
  }, [posts, feedScope, cityFilter]);

  return (
    <section aria-label="Bảng tin khoảnh khắc">
      {/* Top Stories Strip */}
      <StoriesBar />

      {/* Quick Post Composer Bar */}
      <div className="feed-composer-bar">
        <Avatar profile={profile} size={40} />
        <button
          type="button"
          className="feed-composer-trigger"
          onClick={() => setShowCreatePost(true)}
        >
          Chia sẻ khoảnh khắc hoặc rủ ai đó đi cà phê...
        </button>
        <button
          type="button"
          className="icon-circle primary"
          onClick={() => setShowCreatePost(true)}
          title="Đăng bài viết"
          aria-label="Đăng bài viết"
        >
          <ImagePlus size={18} />
        </button>
      </div>

      {/* Quick Area Filter Pills */}
      <div className="chips" style={{ marginBottom: 16 }}>
        {[
          ['all', '✨ Tất cả bảng tin'],
          ['hue', '🌸 Sinh viên Huế'],
          ['dn', '🌊 Sinh viên Đà Nẵng'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`chip ${feedScope === id ? 'active' : ''}`}
            style={{ padding: '6px 13px', fontSize: 12.5 }}
            onClick={() => setFeedScope(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Feed List */}
      {filteredPosts.length > 0 ? (
        <div className="feed-list">
          {filteredPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Sparkles size={26} />}
          title="Chưa có bài đăng nào ở khu vực này"
          description="Hãy là người đầu tiên chia sẻ một khoảnh khắc đẹp để mọi người bắt chuyện với bạn nhé!"
          actionLabel="Đăng bài đầu tiên"
          onAction={() => setShowCreatePost(true)}
        />
      )}
    </section>
  );
}
