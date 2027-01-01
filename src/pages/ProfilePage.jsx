/* ==========================================================================
   ProfilePage — Instagram-Inspired Personal Profile + Dating Stats & Grid
   Posts Grid | Dating Album | Saved Posts + Edit Profile & Settings
   ========================================================================== */
import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Edit3,
  GraduationCap,
  Grid3X3,
  Heart,
  Images,
  MapPin,
  MessageCircle,
  PlusSquare,
  Ruler,
  Settings,
} from 'lucide-react';
import Avatar from '../components/common/Avatar';
import VerifiedBadge from '../components/common/VerifiedBadge';
import EmptyState from '../components/common/EmptyState';
import { useAppStore } from '../hooks/useAppStore';
import { GENDER_LABELS, INTEREST_EMOJIS } from '../utils/constants';
import { calcAge, getProfilePhotos, getSchoolName, usernameOf } from '../utils/formatters';

export default function ProfilePage() {
  const {
    user,
    profile,
    schools,
    posts,
    matches,
    incomingLikes,
    setEditingProfile,
    setShowCreatePost,
    setShowSettings,
    setCommentsPostId,
  } = useAppStore();

  const [tab, setTab] = useState('posts'); // posts | album | saved

  const myPosts = useMemo(() => posts.filter((p) => p.user_id === user?.id), [posts, user?.id]);
  const savedPosts = useMemo(
    () => posts.filter((p) => (p.saved_by || []).includes(user?.id)),
    [posts, user?.id]
  );
  const albumPhotos = getProfilePhotos(profile);

  const followersCount = incomingLikes.length + matches.length + myPosts.reduce((s, p) => s + (p.likes?.length || 0), 0);
  const followingCount = matches.length;

  return (
    <section aria-label="Hồ sơ cá nhân">
      {/* Instagram-style Profile Header Card */}
      <div className="profile-header-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="font-bold" style={{ fontSize: 16 }}>
              @{usernameOf(profile)}
            </span>
            <VerifiedBadge size={17} />
          </div>
          <button
            type="button"
            className="icon-circle"
            style={{ width: 36, height: 36 }}
            onClick={() => setShowSettings(true)}
            title="Cài đặt tài khoản"
            aria-label="Cài đặt"
          >
            <Settings size={18} />
          </button>
        </div>

        <div className="ig-profile-top">
          <Avatar profile={profile} size={82} ring />
          <div className="ig-stats">
            <div>
              <div className="ig-stat-val">{myPosts.length}</div>
              <div className="ig-stat-lbl">Bài viết</div>
            </div>
            <div>
              <div className="ig-stat-val">{followersCount}</div>
              <div className="ig-stat-lbl">Followers</div>
            </div>
            <div>
              <div className="ig-stat-val">{followingCount}</div>
              <div className="ig-stat-lbl">Following</div>
            </div>
          </div>
        </div>

        {/* Name, School & Bio */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>
            {profile?.display_name || 'Sinh viên'}, {calcAge(profile?.birth_year)}
          </div>
          <div className="text-sm text-secondary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <GraduationCap size={15} color="var(--primary)" />
            <span>
              {getSchoolName(profile?.school_domain, schools)}
              {profile?.major ? ` • ${profile.major}` : ''}
            </span>
          </div>
          {profile?.bio && <p className="text-sm" style={{ lineHeight: 1.55 }}>{profile.bio}</p>}
        </div>

        {/* Dating Info Badges */}
        <div className="chips" style={{ marginBottom: 14 }}>
          {profile?.city && (
            <span className="badge badge-primary">
              <MapPin size={12} /> {profile.city}
            </span>
          )}
          {profile?.height_cm && (
            <span className="badge badge-ok">
              <Ruler size={12} /> {profile.height_cm} cm
            </span>
          )}
          {profile?.year_of_study && <span className="badge">Năm {profile.year_of_study}</span>}
          {profile?.seeking && (
            <span className="badge">Tìm kiếm: {GENDER_LABELS[profile.seeking] || 'Tất cả'}</span>
          )}
        </div>

        {/* Interests */}
        {Array.isArray(profile?.interests) && profile.interests.length > 0 && (
          <div className="chips" style={{ marginBottom: 16 }}>
            {profile.interests.map((it) => (
              <span key={it} className="chip chip-static" style={{ fontSize: 12, padding: '5px 11px' }}>
                <span>{INTEREST_EMOJIS[it] || '✨'}</span>
                <span>{it}</span>
              </span>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid-2" style={{ gap: 10 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingProfile(true)}>
            <Edit3 size={15} />
            <span>Chỉnh sửa hồ sơ</span>
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={() => setShowCreatePost(true)}>
            <PlusSquare size={15} />
            <span>Đăng khoảnh khắc</span>
          </button>
        </div>

        <p className="text-xs text-muted" style={{ marginTop: 12 }}>
          Email xác thực (riêng tư): {profile?.email}
        </p>
      </div>

      {/* Content Tabs: Posts | Album | Saved */}
      <div className="profile-tabs">
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'posts' ? 'active' : ''}`}
          onClick={() => setTab('posts')}
        >
          <Grid3X3 size={15} />
          <span>Bài viết</span>
        </button>
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'album' ? 'active' : ''}`}
          onClick={() => setTab('album')}
        >
          <Images size={15} />
          <span>Album ({albumPhotos.length})</span>
        </button>
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'saved' ? 'active' : ''}`}
          onClick={() => setTab('saved')}
        >
          <Bookmark size={15} />
          <span>Đã lưu ({savedPosts.length})</span>
        </button>
      </div>

      {/* Tab Panel: My Posts */}
      {tab === 'posts' && (
        myPosts.length > 0 ? (
          <div className="ig-grid">
            {myPosts.map((post) => (
              <div
                key={post.id}
                className="ig-grid-tile"
                onClick={() => setCommentsPostId(post.id)}
              >
                {post.media_type === 'video' ? (
                  <video src={post.media_url} muted />
                ) : (
                  <img src={post.media_url} alt={post.caption} loading="lazy" />
                )}
                <div className="ig-grid-hover">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Heart size={15} fill="#fff" /> {(post.likes || []).length}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MessageCircle size={15} fill="#fff" /> {(post.comments || []).length}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<PlusSquare size={24} />}
            title="Chưa có bài viết nào"
            description="Chia sẻ ảnh cà phê, du lịch hoặc đời sống sinh viên để hồ sơ thêm thu hút trên bảng tin!"
            actionLabel="Đăng bài đầu tiên"
            onAction={() => setShowCreatePost(true)}
          />
        )
      )}

      {/* Tab Panel: Dating Photo Album */}
      {tab === 'album' && (
        albumPhotos.length > 0 ? (
          <div className="ig-grid">
            {albumPhotos.map((url, idx) => (
              <div key={idx} className="ig-grid-tile" onClick={() => setEditingProfile(true)}>
                <img src={url} alt={`Ảnh hồ sơ ${idx + 1}`} />
                {idx === 0 && (
                  <span
                    className="badge badge-primary"
                    style={{ position: 'absolute', bottom: 6, left: 6, background: 'var(--primary)', color: '#fff' }}
                  >
                    Ảnh chính
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Images size={24} />}
            title="Chưa có ảnh trong album hẹn hò"
            description="Thêm tối đa 4 ảnh đẹp nhất để tăng tỷ lệ Match trên thẻ Khám phá."
            actionLabel="Thêm ảnh ngay"
            onAction={() => setEditingProfile(true)}
          />
        )
      )}

      {/* Tab Panel: Saved Posts */}
      {tab === 'saved' && (
        savedPosts.length > 0 ? (
          <div className="ig-grid">
            {savedPosts.map((post) => (
              <div
                key={post.id}
                className="ig-grid-tile"
                onClick={() => setCommentsPostId(post.id)}
              >
                <img src={post.media_url} alt={post.caption} loading="lazy" />
                <div className="ig-grid-hover">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Heart size={15} fill="#fff" /> {(post.likes || []).length}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Bookmark size={24} />}
            title="Chưa lưu bài viết nào"
            description="Nhấn biểu tượng dấu trang trên các bài viết bạn thích ở Bảng tin để xem lại tại đây."
          />
        )
      )}
    </section>
  );
}
