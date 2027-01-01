/* ==========================================================================
   SwipeCard — Tinder + Reference-image Draggable Profile Card
   Supports pointer drag left/right/up, multi-photo tap carousel, Match %
   ========================================================================== */
import React, { useRef, useState } from 'react';
import { Info, MapPin, Sparkles } from 'lucide-react';
import VerifiedBadge from '../common/VerifiedBadge';
import {
  avatarGradient,
  calcAge,
  computeMatchScore,
  estimateDistanceKm,
  formatPresence,
  getProfilePhotos,
  initialsOf,
} from '../../utils/formatters';

export default function SwipeCard({
  profile,
  me,
  flyDirection,
  onSwipe,
  onOpenDetail,
}) {
  const photos = getProfilePhotos(profile);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const startRef = useRef({ x: 0, y: 0 });
  const movedRef = useRef(false);

  const matchScore = computeMatchScore(me, profile);
  const distanceKm = estimateDistanceKm(me, profile);
  const presence = formatPresence(profile.last_seen);
  const age = calcAge(profile.birth_year);

  const onPointerDown = (e) => {
    if (e.button > 0 || e.target.closest('button')) return;
    startRef.current = { x: e.clientX, y: e.clientY };
    movedRef.current = false;
    setDrag({ x: 0, y: 0, active: true });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!drag.active) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) movedRef.current = true;
    setDrag({ x: dx, y: dy * 0.45, active: true });
  };

  const onPointerUp = () => {
    if (!drag.active) return;
    const { x, y } = drag;
    setDrag({ x: 0, y: 0, active: false });
    if (x > 95) {
      onSwipe('right');
    } else if (x < -95) {
      onSwipe('left');
    } else if (y < -85) {
      onSwipe('up');
    }
  };

  const likeOpacity = Math.min(1, Math.max(0, drag.x / 100));
  const nopeOpacity = Math.min(1, Math.max(0, -drag.x / 100));
  const superOpacity = Math.min(1, Math.max(0, -drag.y / 80));

  const transform = drag.active
    ? `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x * 0.045}deg)`
    : undefined;

  const flyClass =
    flyDirection === 'right'
      ? 'fly-right'
      : flyDirection === 'left'
        ? 'fly-left'
        : flyDirection === 'up'
          ? 'fly-up'
          : '';

  return (
    <article
      className={`swipe-card ${drag.active ? 'dragging' : ''} ${flyClass}`}
      style={{ transform }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* Multi-photo Progress Bars */}
      {photos.length > 1 && (
        <div className="photo-bars">
          {photos.map((_, idx) => (
            <div key={idx} className={`photo-bar ${idx === photoIdx ? 'active' : ''}`} />
          ))}
        </div>
      )}

      {/* Photo or Fallback Gradient */}
      {photos.length > 0 ? (
        <img
          className="swipe-photo"
          src={photos[Math.min(photoIdx, photos.length - 1)]}
          alt={profile.display_name || 'Sinh viên'}
          draggable={false}
        />
      ) : (
        <div
          className="swipe-fallback-bg"
          style={{ background: avatarGradient(profile.id || profile.display_name) }}
        >
          {initialsOf(profile.display_name)}
        </div>
      )}

      {/* Photo Tap Zones */}
      {photos.length > 1 && (
        <>
          <button
            type="button"
            className="photo-tap-zone photo-tap-left"
            aria-label="Ảnh trước"
            onClick={(e) => {
              e.stopPropagation();
              setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
            }}
          />
          <button
            type="button"
            className="photo-tap-zone photo-tap-right"
            aria-label="Ảnh tiếp theo"
            onClick={(e) => {
              e.stopPropagation();
              setPhotoIdx((i) => (i + 1) % photos.length);
            }}
          />
        </>
      )}

      {/* Top Glass Pills (Reference Image Style: Distance + Match Score + Detail Button) */}
      <div className="swipe-top-pills">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="glass-pill">
            <MapPin size={13} />
            <span>{distanceKm} km</span>
          </span>
          <span className="glass-pill" style={{ background: 'rgba(108, 71, 255, 0.78)' }}>
            <Sparkles size={12} />
            <span>{matchScore}% Match</span>
          </span>
        </div>

        <button
          type="button"
          className="glass-pill"
          style={{ padding: 8 }}
          title="Xem chi tiết hồ sơ"
          aria-label="Xem chi tiết hồ sơ"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetail();
          }}
        >
          <Info size={16} />
        </button>
      </div>

      {/* Swipe Stamps */}
      <div className="swipe-stamp like" style={{ opacity: likeOpacity }}>
        THÍCH
      </div>
      <div className="swipe-stamp nope" style={{ opacity: nopeOpacity }}>
        BỎ QUA
      </div>
      <div className="swipe-stamp super" style={{ opacity: superOpacity }}>
        SUPER LIKE
      </div>

      {/* Bottom Gradient Info Overlay */}
      <div
        className="swipe-gradient"
        onClick={() => {
          if (!movedRef.current) onOpenDetail();
        }}
      >
        {presence.online && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: '#6ee7b7', marginBottom: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: '#10b981' }} />
            <span>Đang hoạt động</span>
          </div>
        )}

        <div className="swipe-name-row">
          <span className="truncate">
            {profile.display_name || 'Sinh viên'}
            {age ? `, ${age}` : ''}
          </span>
          {profile.verified !== false && <VerifiedBadge size={20} />}
        </div>

        <div className="swipe-meta">
          <span className="truncate">
            {[profile.school_name, profile.city].filter(Boolean).join(' • ')}
          </span>
        </div>

        {Array.isArray(profile.interests) && profile.interests.length > 0 && (
          <div className="swipe-interests-mini">
            {profile.interests.slice(0, 4).map((it) => (
              <span key={it}>{it}</span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
