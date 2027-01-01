/* ==========================================================================
   DiscoverPage — Tinder + Reference-Image Dating Swipe Deck
   Top Stories Strip + Draggable Profile Cards + Like / Dislike / Super Like
   ========================================================================== */
import React, { useEffect, useState } from 'react';
import { Heart, MailPlus, RefreshCw, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import EmptyState from '../components/common/EmptyState';
import StoriesBar from '../components/feed/StoriesBar';
import SwipeCard from '../components/dating/SwipeCard';
import { useAppStore } from '../hooks/useAppStore';

export default function DiscoverPage() {
  const {
    user,
    profile: me,
    discoverQueue,
    lastSwipedProfile,
    cityFilter,
    setCityFilter,
    schools,
    swipeUser,
    rewindLastSwipe,
    refreshDiscover,
    openProfileModal,
    setIntroLikeTarget,
  } = useAppStore();

  const [flyDir, setFlyDir] = useState(null);
  const [busy, setBusy] = useState(false);

  const currentCard = discoverQueue[0] || null;
  const nextCard = discoverQueue[1] || null;

  const triggerSwipe = (dir) => {
    if (!currentCard || busy) return;
    setBusy(true);
    setFlyDir(dir);
    setTimeout(async () => {
      try {
        if (dir === 'right') await swipeUser(currentCard, true);
        else if (dir === 'left') await swipeUser(currentCard, false);
        else if (dir === 'up') await swipeUser(currentCard, true, { superLike: true });
      } finally {
        setFlyDir(null);
        setBusy(false);
      }
    }, 240);
  };

  // Keyboard shortcuts: Left = Pass, Right = Like, Up = Super Like
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') triggerSwipe('left');
      else if (e.key === 'ArrowRight') triggerSwipe('right');
      else if (e.key === 'ArrowUp') {
        e.preventDefault();
        triggerSwipe('up');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentCard?.id, busy]);

  return (
    <section className="discover-shell" aria-label="Hẹn hò quẹt thẻ">
      {/* Stories Bar at top (Directly echoing left screen of reference image!) */}
      <StoriesBar />

      {/* Quick City Switcher */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div className="chips">
          {[
            ['tat_ca', 'Tất cả'],
            ['Huế', 'TP. Huế'],
            ['Đà Nẵng', 'Đà Nẵng'],
          ].map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              className={`chip ${cityFilter === val ? 'active' : ''}`}
              style={{ padding: '5px 13px', fontSize: 12.5 }}
              onClick={() => setCityFilter(val)}
            >
              {lbl}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="icon-circle"
          style={{ width: 34, height: 34 }}
          title="Làm mới danh sách"
          aria-label="Làm mới danh sách"
          onClick={() => refreshDiscover(user?.id, cityFilter, schools)}
        >
          <RefreshCw size={15} />
        </button>
      </div>

      {/* Swipe Card Stage */}
      {currentCard ? (
        <div className="discover-stage">
          <div className="swipe-deck">
            {nextCard && (
              <div className="swipe-card-bg">
                {nextCard.avatar_url && (
                  <img
                    src={nextCard.avatar_url}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
              </div>
            )}

            <SwipeCard
              key={currentCard.id}
              profile={currentCard}
              me={me}
              flyDirection={flyDir}
              onSwipe={triggerSwipe}
              onOpenDetail={() => openProfileModal(currentCard)}
            />
          </div>

          {/* Action Buttons (Matches reference image: X white, Heart violet, Star gold + Rewind & Intro) */}
          <div className="dating-action-bar">
            <button
              type="button"
              className="dating-btn dating-btn-sm"
              title="Hoàn tác lượt vừa rồi"
              aria-label="Hoàn tác"
              onClick={rewindLastSwipe}
              disabled={!lastSwipedProfile}
              style={{ opacity: lastSwipedProfile ? 1 : 0.45 }}
            >
              <RotateCcw size={18} />
            </button>

            <button
              type="button"
              className="dating-btn dating-btn-pass"
              title="Bỏ qua (Phím ←)"
              aria-label="Bỏ qua"
              onClick={() => triggerSwipe('left')}
            >
              <X size={26} strokeWidth={2.6} />
            </button>

            <button
              type="button"
              className="dating-btn dating-btn-like"
              title="Thích (Phím →)"
              aria-label="Thích"
              onClick={() => triggerSwipe('right')}
            >
              <Heart size={30} fill="currentColor" />
            </button>

            <button
              type="button"
              className="dating-btn dating-btn-super"
              title="Super Like (Phím ↑)"
              aria-label="Super Like"
              onClick={() => triggerSwipe('up')}
            >
              <Star size={25} fill="currentColor" />
            </button>

            <button
              type="button"
              className="dating-btn dating-btn-sm"
              title="Gửi lời chào kèm Thích"
              aria-label="Gửi lời chào"
              onClick={() => setIntroLikeTarget(currentCard)}
            >
              <MailPlus size={18} color="var(--primary)" />
            </button>
          </div>

          <p className="text-xs text-muted" style={{ textAlign: 'center', marginTop: 4 }}>
            Vuốt trái/phải hoặc dùng phím ← → ↑ • Chạm vào thẻ để xem đầy đủ hồ sơ
          </p>
        </div>
      ) : (
        <EmptyState
          icon={<Sparkles size={28} />}
          title="Bạn đã xem hết hồ sơ trong khu vực này!"
          description="Thử chuyển khu vực Huế / Đà Nẵng, bấm hoàn tác hoặc tải lại danh sách để tiếp tục nhé."
          actionLabel="Tải lại danh sách"
          onAction={() => refreshDiscover(user?.id, cityFilter, schools)}
        />
      )}
    </section>
  );
}
