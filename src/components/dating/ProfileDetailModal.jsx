/* ==========================================================================
   ProfileDetailModal — Styled directly after right screen of reference image
   Full hero photo + 90% Match pill + rounded sheet + interests + dark action bar
   ========================================================================== */
import React, { useState } from 'react';
import {
  ArrowLeft,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  Ruler,
  Star,
  User,
  X,
} from 'lucide-react';
import VerifiedBadge from '../common/VerifiedBadge';
import { useAppStore } from '../../hooks/useAppStore';
import { INTEREST_EMOJIS, GENDER_LABELS } from '../../utils/constants';
import {
  avatarGradient,
  calcAge,
  computeMatchScore,
  estimateDistanceKm,
  formatPresence,
  getProfilePhotos,
  initialsOf,
} from '../../utils/formatters';

export default function ProfileDetailModal() {
  const {
    user,
    profile: me,
    matches,
    profileModalUser,
    setProfileModalUser,
    swipeUser,
    openDirectChatWith,
    setIntroLikeTarget,
  } = useAppStore();

  const [photoIdx, setPhotoIdx] = useState(0);

  if (!profileModalUser) return null;

  const p = profileModalUser;
  const photos = getProfilePhotos(p);
  const safeIdx = Math.min(photoIdx, Math.max(0, photos.length - 1));
  const age = calcAge(p.birth_year);
  const matchScore = computeMatchScore(me, p);
  const distanceKm = estimateDistanceKm(me, p);
  const presence = formatPresence(p.last_seen);
  const isMe = p.id === user?.id;
  const isAlreadyMatched = matches.some((m) => m.partner_id === p.id);

  const close = () => {
    setPhotoIdx(0);
    setProfileModalUser(null);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-sheet profile-detail-modal">
        {/* Hero Image Header */}
        <div className="pd-hero">
          {photos.length > 0 ? (
            <img src={photos[safeIdx]} alt={p.display_name || 'Sinh viên'} />
          ) : (
            <div
              className="swipe-fallback-bg"
              style={{ background: avatarGradient(p.id || p.display_name) }}
            >
              {initialsOf(p.display_name)}
            </div>
          )}

          {photos.length > 1 && (
            <>
              <div className="photo-bars">
                {photos.map((_, idx) => (
                  <div key={idx} className={`photo-bar ${idx === safeIdx ? 'active' : ''}`} />
                ))}
              </div>
              <button
                type="button"
                className="photo-tap-zone photo-tap-left"
                onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                aria-label="Ảnh trước"
              />
              <button
                type="button"
                className="photo-tap-zone photo-tap-right"
                onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                aria-label="Ảnh sau"
              />
            </>
          )}

          <div className="swipe-top-pills" style={{ top: 18 }}>
            <button
              type="button"
              className="icon-circle"
              style={{ width: 38, height: 38, background: 'rgba(255,255,255,0.9)', color: '#141320' }}
              onClick={close}
              aria-label="Đóng"
            >
              <ArrowLeft size={18} />
            </button>
            <span className="glass-pill">
              <MapPin size={13} />
              <span>{distanceKm} km away</span>
            </span>
          </div>

          {/* 90% Match Ring Pill (Reference image signature!) */}
          {!isMe && (
            <div className="pd-match-pill">
              <span className="pd-match-ring">{matchScore}%</span>
              <span>Match</span>
            </div>
          )}
        </div>

        {/* Rounded Sheet Body */}
        <div className="pd-sheet-body">
          {/* Name + Quick Message Violet Button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 22, fontWeight: 800 }}>
                <span className="truncate">
                  {p.display_name || 'Sinh viên'}
                  {age ? `, ${age}` : ''}
                </span>
                {p.verified !== false && <VerifiedBadge size={19} />}
              </div>
              <div className="text-xs text-muted" style={{ fontWeight: 700, letterSpacing: '0.04em', marginTop: 2 }}>
                {(p.city || 'HUẾ & ĐÀ NẴNG').toUpperCase()}
                {presence.text ? ` • ${presence.text}` : ''}
              </div>
            </div>

            {!isMe && (
              <button
                type="button"
                className="icon-circle primary"
                style={{ width: 44, height: 44 }}
                title="Nhắn tin ngay"
                aria-label="Nhắn tin ngay"
                onClick={() => openDirectChatWith(p)}
              >
                <MessageCircle size={20} />
              </button>
            )}
          </div>

          {/* Description / Bio */}
          {p.bio && (
            <div>
              <h4 style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 6 }}>Giới thiệu</h4>
              <p className="text-secondary text-sm" style={{ lineHeight: 1.6 }}>
                {p.bio}
              </p>
            </div>
          )}

          {/* Interests with Emoji Icons (Reference Image Style!) */}
          {Array.isArray(p.interests) && p.interests.length > 0 && (
            <div>
              <h4 style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 8 }}>Sở thích</h4>
              <div className="chips">
                {p.interests.map((it) => (
                  <span key={it} className="chip chip-static" style={{ padding: '6px 12px', fontSize: 12.5 }}>
                    <span>{INTEREST_EMOJIS[it] || '✨'}</span>
                    <span>{it}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Personal Info Table (Age, Height, School, Major) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4, borderTop: '1px solid var(--border)' }}>
            <h4 style={{ fontSize: 13.5, fontWeight: 800 }}>Thông tin sinh viên</h4>
            {p.school_name && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
                <span className="text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <GraduationCap size={15} /> Trường học
                </span>
                <span className="font-bold" style={{ textAlign: 'right' }}>{p.school_name}</span>
              </div>
            )}
            {p.major && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
                <span className="text-muted">Ngành học</span>
                <span className="font-bold">
                  {p.major}
                  {p.year_of_study ? ` (Năm ${p.year_of_study})` : ''}
                </span>
              </div>
            )}
            {p.height_cm && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
                <span className="text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Ruler size={15} /> Chiều cao
                </span>
                <span className="font-bold">{p.height_cm} cm</span>
              </div>
            )}
            {p.gender && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
                <span className="text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <User size={15} /> Giới tính
                </span>
                <span className="font-bold">{GENDER_LABELS[p.gender] || 'Khác'}</span>
              </div>
            )}
          </div>

          {/* Dark Floating Action Pill (Reference Image Bottom Bar!) */}
          {!isMe && !isAlreadyMatched && (
            <div className="pd-floating-actions">
              <button
                type="button"
                className="dating-btn"
                style={{ width: 48, height: 48, background: '#fff', color: '#141320' }}
                title="Bỏ qua"
                onClick={() => {
                  swipeUser(p, false);
                  close();
                }}
              >
                <X size={22} strokeWidth={2.6} />
              </button>

              <button
                type="button"
                className="dating-btn"
                style={{ width: 54, height: 54, background: 'var(--primary)', color: '#fff', boxShadow: '0 8px 20px var(--primary-glow)' }}
                title="Thích"
                onClick={() => {
                  swipeUser(p, true);
                  close();
                }}
              >
                <Heart size={24} fill="currentColor" />
              </button>

              <button
                type="button"
                className="dating-btn"
                style={{ width: 48, height: 48, background: 'var(--accent-gold)', color: '#141320' }}
                title="Super Like"
                onClick={() => {
                  swipeUser(p, true, { superLike: true });
                  close();
                }}
              >
                <Star size={21} fill="currentColor" />
              </button>

              <button
                type="button"
                className="btn btn-soft btn-sm"
                style={{ borderRadius: 'var(--r-full)', background: 'rgba(255,255,255,0.14)', color: '#fff' }}
                onClick={() => {
                  close();
                  setIntroLikeTarget(p);
                }}
              >
                💌 Lời chào
              </button>
            </div>
          )}

          {!isMe && isAlreadyMatched && (
            <button
              type="button"
              className="btn btn-gradient btn-full"
              onClick={() => openDirectChatWith(p)}
            >
              <MessageCircle size={18} />
              <span>Nhắn tin với {p.display_name}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
