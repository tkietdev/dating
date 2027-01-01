/* ==========================================================================
   ExplorePage — Instagram-Style User Discovery Grid + Rich Filters
   Filter by age range, gender, max distance, city, school & interests
   ========================================================================== */
import React, { useMemo, useState } from 'react';
import {
  Compass,
  Heart,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import EmptyState from '../components/common/EmptyState';
import VerifiedBadge from '../components/common/VerifiedBadge';
import { useAppStore } from '../hooks/useAppStore';
import { INTERESTS_LIST, INTEREST_EMOJIS } from '../utils/constants';
import {
  avatarGradient,
  calcAge,
  computeMatchScore,
  estimateDistanceKm,
  formatPresence,
  getProfilePhotos,
  initialsOf,
} from '../utils/formatters';

export default function ExplorePage() {
  const {
    profile: me,
    exploreUsers,
    openProfileModal,
    swipeUser,
  } = useAppStore();

  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [city, setCity] = useState('all');
  const [gender, setGender] = useState('all');
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(28);
  const [maxDistance, setMaxDistance] = useState(100);
  const [school, setSchool] = useState('all');
  const [selectedInterests, setSelectedInterests] = useState([]);

  const availableSchools = useMemo(() => {
    return [...new Set(exploreUsers.map((u) => u.school_name).filter(Boolean))].sort();
  }, [exploreUsers]);

  const toggleInterest = (it) => {
    setSelectedInterests((prev) =>
      prev.includes(it) ? prev.filter((x) => x !== it) : [...prev, it]
    );
  };

  const resetFilters = () => {
    setQuery('');
    setCity('all');
    setGender('all');
    setMinAge(18);
    setMaxAge(28);
    setMaxDistance(100);
    setSchool('all');
    setSelectedInterests([]);
  };

  const activeFilterCount =
    (city !== 'all' ? 1 : 0) +
    (gender !== 'all' ? 1 : 0) +
    (minAge > 18 || maxAge < 28 ? 1 : 0) +
    (maxDistance < 100 ? 1 : 0) +
    (school !== 'all' ? 1 : 0) +
    selectedInterests.length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exploreUsers.filter((u) => {
      const age = Number(calcAge(u.birth_year)) || 20;
      const dist = estimateDistanceKm(me, u);
      if (city !== 'all' && u.city !== city) return false;
      if (gender !== 'all' && u.gender !== gender) return false;
      if (age < minAge || age > maxAge) return false;
      if (maxDistance < 100 && dist > maxDistance) return false;
      if (school !== 'all' && u.school_name !== school) return false;
      if (selectedInterests.length) {
        const uInts = Array.isArray(u.interests) ? u.interests : [];
        if (!selectedInterests.some((it) => uInts.includes(it))) return false;
      }
      if (q) {
        const hay = `${u.display_name || ''} ${u.school_name || ''} ${u.major || ''} ${u.bio || ''} ${(u.interests || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exploreUsers, me, query, city, gender, minAge, maxAge, maxDistance, school, selectedInterests]);

  return (
    <section aria-label="Khám phá sinh viên mới">
      {/* Search & Filter Toggle Row */}
      <div className="explore-search-row">
        <div className="search-input-wrap">
          <Search size={17} />
          <input
            className="input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên, trường, ngành học, sở thích..."
          />
        </div>
        <button
          type="button"
          className={`btn ${showFilters || activeFilterCount > 0 ? 'btn-primary' : 'btn-outline'}`}
          style={{ borderRadius: 'var(--r-full)', padding: '0 16px' }}
          onClick={() => setShowFilters((s) => !s)}
        >
          <SlidersHorizontal size={16} />
          <span>Bộ lọc{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
        </button>
      </div>

      {/* Collapsible Filter Panel */}
      {showFilters && (
        <div className="filter-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: 15, fontWeight: 800 }}>Bộ lọc khám phá nâng cao</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              <RotateCcw size={14} />
              <span>Đặt lại</span>
            </button>
          </div>

          <div className="grid-2">
            <div>
              <label className="text-xs font-bold text-secondary" style={{ display: 'block', marginBottom: 6 }}>
                Khu vực
              </label>
              <select className="select" value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="all">Huế &amp; Đà Nẵng</option>
                <option value="Huế">TP. Huế</option>
                <option value="Đà Nẵng">TP. Đà Nẵng</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-secondary" style={{ display: 'block', marginBottom: 6 }}>
                Giới tính
              </label>
              <select className="select" value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="all">Mọi giới tính</option>
                <option value="nu">Nữ</option>
                <option value="nam">Nam</option>
                <option value="khac">Khác</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div>
              <label className="text-xs font-bold text-secondary" style={{ display: 'block', marginBottom: 6 }}>
                Độ tuổi: {minAge} – {maxAge} tuổi
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  type="number"
                  min={18}
                  max={maxAge}
                  value={minAge}
                  onChange={(e) => setMinAge(Math.max(18, Number(e.target.value) || 18))}
                  aria-label="Tuổi tối thiểu"
                />
                <input
                  className="input"
                  type="number"
                  min={minAge}
                  max={40}
                  value={maxAge}
                  onChange={(e) => setMaxAge(Math.min(40, Number(e.target.value) || 28))}
                  aria-label="Tuổi tối đa"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-secondary" style={{ display: 'block', marginBottom: 6 }}>
                Khoảng cách tối đa: {maxDistance >= 100 ? 'Không giới hạn' : `${maxDistance} km`}
              </label>
              <input
                type="range"
                min={2}
                max={100}
                value={maxDistance}
                onChange={(e) => setMaxDistance(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--primary)', marginTop: 10 }}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-secondary" style={{ display: 'block', marginBottom: 6 }}>
              Trường đại học
            </label>
            <select className="select" value={school} onChange={(e) => setSchool(e.target.value)}>
              <option value="all">Tất cả các trường</option>
              {availableSchools.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-secondary" style={{ display: 'block', marginBottom: 8 }}>
              Lọc theo sở thích
            </label>
            <div className="chips">
              {INTERESTS_LIST.slice(0, 12).map((it) => (
                <button
                  key={it}
                  type="button"
                  className={`chip ${selectedInterests.includes(it) ? 'active' : ''}`}
                  style={{ fontSize: 12, padding: '5px 10px' }}
                  onClick={() => toggleInterest(it)}
                >
                  <span>{INTEREST_EMOJIS[it] || '✨'}</span>
                  <span>{it}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
          padding: '0 2px',
        }}
      >
        <span className="text-sm font-bold text-secondary">
          Đang hiển thị {filtered.length} hồ sơ nổi bật
        </span>
        {activeFilterCount > 0 && (
          <button type="button" className="text-xs font-bold" style={{ color: 'var(--primary)' }} onClick={resetFilters}>
            Xóa bộ lọc
          </button>
        )}
      </div>

      {/* Instagram-Style User Grid */}
      {filtered.length > 0 ? (
        <div className="explore-grid">
          {filtered.map((u) => {
            const photos = getProfilePhotos(u);
            const score = computeMatchScore(me, u);
            const dist = estimateDistanceKm(me, u);
            const presence = formatPresence(u.last_seen);
            return (
              <article
                key={u.id}
                className="explore-card"
                onClick={() => openProfileModal(u)}
              >
                {photos.length ? (
                  <img src={photos[0]} alt={u.display_name} loading="lazy" />
                ) : (
                  <div
                    className="swipe-fallback-bg"
                    style={{ background: avatarGradient(u.id), fontSize: 42 }}
                  >
                    {initialsOf(u.display_name)}
                  </div>
                )}

                <span className="explore-match-pill">{score}% Match</span>

                <div className="explore-quick-actions">
                  <button
                    type="button"
                    className="explore-mini-btn"
                    title="Thích"
                    aria-label={`Thích ${u.display_name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      swipeUser(u, true);
                    }}
                  >
                    <Heart size={15} />
                  </button>
                  <button
                    type="button"
                    className="explore-mini-btn"
                    title="Super Like"
                    aria-label={`Super Like ${u.display_name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      swipeUser(u, true, { superLike: true });
                    }}
                  >
                    <Star size={15} />
                  </button>
                </div>

                <div className="explore-card-overlay">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 800, fontSize: 15 }}>
                    <span className="truncate">
                      {u.display_name}, {calcAge(u.birth_year)}
                    </span>
                    {u.verified !== false && <VerifiedBadge size={15} />}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 11.5,
                      opacity: 0.88,
                      marginTop: 2,
                    }}
                  >
                    {presence.online && (
                      <span style={{ width: 7, height: 7, borderRadius: 99, background: '#10b981', flexShrink: 0 }} />
                    )}
                    <MapPin size={11} />
                    <span className="truncate">
                      {dist} km • {u.city}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Compass size={26} />}
          title="Không tìm thấy hồ sơ phù hợp"
          description="Thử nới lỏng khoảng cách, độ tuổi hoặc xóa bớt bộ lọc để khám phá thêm nhiều bạn mới."
          actionLabel="Đặt lại bộ lọc"
          onAction={resetFilters}
        />
      )}
    </section>
  );
}
