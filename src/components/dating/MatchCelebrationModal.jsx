/* ==========================================================================
   MatchCelebrationModal — Mutual Match Celebration Overlay
   ========================================================================== */
import React from 'react';
import { Heart, MessageCircle, Sparkles } from 'lucide-react';
import Avatar from '../common/Avatar';
import { useAppStore } from '../../hooks/useAppStore';

export default function MatchCelebrationModal() {
  const {
    profile,
    matchModalPartner,
    setMatchModalPartner,
    setActiveTab,
    setChatMode,
    setActiveMatchId,
  } = useAppStore();

  if (!matchModalPartner) return null;

  const goChat = () => {
    const matchId = matchModalPartner.match_id;
    setMatchModalPartner(null);
    setActiveTab('chat');
    setChatMode('dm');
    if (matchId) setActiveMatchId(matchId);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setMatchModalPartner(null);
      }}
    >
      <div className="modal-sheet" style={{ textAlign: 'center', maxWidth: 400, padding: 28 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 14px',
            borderRadius: 'var(--r-full)',
            background: 'var(--primary-soft)',
            color: 'var(--primary)',
            fontSize: 12.5,
            fontWeight: 800,
            marginBottom: 12,
          }}
        >
          <Sparkles size={14} />
          <span>IT&apos;S A MATCH!</span>
        </div>

        <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>Tương hợp thành công!</h2>
        <p className="text-secondary text-sm" style={{ marginBottom: 22 }}>
          Bạn và <strong>{matchModalPartner.display_name}</strong> đều đã thích nhau. Gửi lời chào đầu tiên ngay nhé!
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginBottom: 24 }}>
          <Avatar profile={profile} size={78} ring />
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 'var(--r-full)',
              background: 'var(--brand-gradient)',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'pulseSoft 1.4s infinite',
            }}
          >
            <Heart size={20} fill="currentColor" />
          </div>
          <Avatar profile={matchModalPartner} size={78} ring />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button type="button" className="btn btn-gradient btn-full" onClick={goChat}>
            <MessageCircle size={18} />
            <span>Nhắn tin ngay</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-full"
            onClick={() => setMatchModalPartner(null)}
          >
            Tiếp tục khám phá
          </button>
        </div>
      </div>
    </div>
  );
}
