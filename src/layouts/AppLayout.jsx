/* ==========================================================================
   AppLayout — Responsive Instagram + Reference-Image Shell
   - Mobile: Sticky Location Header + Floating Dark Pill Bottom Navigation
   - Desktop: Left Navigation Sidebar + Main Stage + Contextual Right Rail
   ========================================================================== */
import React from 'react';
import {
  Compass,
  Flame,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  Moon,
  PlusSquare,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { useAppStore } from '../hooks/useAppStore';
import { useTheme } from '../hooks/useTheme';
import Avatar from '../components/common/Avatar';
import { calcAge, computeMatchScore, formatPresence, getSchoolName } from '../utils/formatters';

const NAV_ITEMS = [
  { id: 'home', label: 'Bảng tin', icon: Home },
  { id: 'explore', label: 'Khám phá', icon: Compass },
  { id: 'discover', label: 'Hẹn hò', icon: Heart },
  { id: 'chat', label: 'Tin nhắn', icon: MessageCircle },
  { id: 'profile', label: 'Hồ sơ', icon: User },
];

const CITY_LABELS = {
  tat_ca: 'Huế & Đà Nẵng',
  Huế: 'TP. Huế',
  'Đà Nẵng': 'TP. Đà Nẵng',
};

export default function AppLayout({ children }) {
  const {
    demoMode,
    profile,
    isAdmin,
    schools,
    activeTab,
    setActiveTab,
    cityFilter,
    setCityFilter,
    totalUnread,
    exploreUsers,
    matches,
    setShowCreatePost,
    setShowSettings,
    openProfileModal,
    openDirectChatWith,
    setChatMode,
    setActiveMatchId,
  } = useAppStore();

  const { theme, toggleTheme } = useTheme();

  const cycleCity = () => {
    const order = ['tat_ca', 'Huế', 'Đà Nẵng'];
    const next = order[(order.indexOf(cityFilter) + 1) % order.length];
    setCityFilter(next);
  };

  const mainClass =
    activeTab === 'chat'
      ? 'app-main chat-wide'
      : activeTab === 'explore'
        ? 'app-main wide'
        : 'app-main';

  const showRightRail = activeTab === 'home' || activeTab === 'discover';
  const suggestions = exploreUsers.slice(0, 4);

  return (
    <div className="app-layout">
      {/* Desktop Left Sidebar */}
      <aside className="desktop-sidebar">
        <div className="brand-row">
          <div className="brand-logo">
            <Flame size={21} fill="currentColor" />
          </div>
          <div>
            <div className="brand-title">VibeDate</div>
            <div className="brand-sub">Huế &amp; Đà Nẵng</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Điều hướng chính">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                className={`sidebar-item ${active ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={20} strokeWidth={active ? 2.5 : 2} />
                <span>{label}</span>
                {id === 'chat' && totalUnread > 0 && (
                  <span className="sidebar-badge">{totalUnread > 9 ? '9+' : totalUnread}</span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            className="btn btn-gradient btn-full"
            style={{ marginTop: 12 }}
            onClick={() => setShowCreatePost(true)}
          >
            <PlusSquare size={18} />
            <span>Đăng khoảnh khắc</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-item" onClick={cycleCity} title="Đổi khu vực">
            <MapPin size={18} color="var(--primary)" />
            <span className="truncate">{CITY_LABELS[cityFilter]}</span>
          </button>

          <button type="button" className="sidebar-item" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span>{theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}</span>
          </button>

          {isAdmin && (
            <a href="/admin.html" className="sidebar-item">
              <ShieldCheck size={18} />
              <span>Trang Quản trị</span>
            </a>
          )}

          <button type="button" className="sidebar-item" onClick={() => setShowSettings(true)}>
            <Settings size={18} />
            <span>Cài đặt</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (Reference Location Pill + Quick Actions) */}
      <header className="mobile-topbar">
        <button
          type="button"
          className="location-trigger"
          onClick={cycleCity}
          title="Chạm để đổi khu vực Huế / Đà Nẵng"
        >
          <span className="location-label">Khu vực</span>
          <span className="location-value">
            <MapPin size={15} color="var(--primary)" fill="var(--primary-soft)" />
            <span>{CITY_LABELS[cityFilter]}</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>▾</span>
          </span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="icon-circle"
            onClick={() => setShowCreatePost(true)}
            title="Đăng bài mới"
            aria-label="Đăng bài mới"
          >
            <PlusSquare size={18} />
          </button>
          <button
            type="button"
            className="icon-circle"
            onClick={toggleTheme}
            title="Đổi Sáng/Tối"
            aria-label="Đổi Sáng Tối"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {isAdmin && (
            <a href="/admin.html" className="icon-circle" title="Quản trị" aria-label="Quản trị">
              <ShieldCheck size={18} />
            </a>
          )}
        </div>
      </header>

      {/* Main Content Wrapper */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {demoMode && (
          <div className="demo-ribbon">
            <Sparkles size={14} />
            <span>Chế độ Demo cục bộ (localStorage) — Đầy đủ tính năng Instagram + Tinder</span>
          </div>
        )}

        {profile?.approved === false && !isAdmin && (
          <div
            className="demo-ribbon"
            style={{ background: 'var(--warn)', color: '#141320' }}
          >
            ⏳ Hồ sơ của bạn đang chờ Admin duyệt trước khi hiển thị công khai trên Khám phá.
          </div>
        )}

        <div className="app-body">
          <main className={mainClass}>{children}</main>

          {/* Desktop Contextual Right Rail */}
          {showRightRail && (
            <aside className="right-rail">
              {/* Current User Mini Card */}
              <div className="card card-compact" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar
                  profile={profile}
                  size={48}
                  ring
                  onClick={() => setActiveTab('profile')}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="font-bold truncate">{profile?.display_name || 'Sinh viên'}</div>
                  <div className="text-xs text-muted truncate">
                    {getSchoolName(profile?.school_domain, schools)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setActiveTab('profile')}
                >
                  Hồ sơ
                </button>
              </div>

              {/* Suggested Matches Widget */}
              <div className="card card-compact">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                  }}
                >
                  <span className="font-bold text-sm">Gợi ý hợp tần số</span>
                  <button
                    type="button"
                    className="text-xs font-bold"
                    style={{ color: 'var(--primary)' }}
                    onClick={() => setActiveTab('explore')}
                  >
                    Xem tất cả
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {suggestions.map((u) => {
                    const score = computeMatchScore(profile, u);
                    const presence = formatPresence(u.last_seen);
                    return (
                      <div
                        key={u.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                      >
                        <Avatar
                          profile={u}
                          size={40}
                          online={presence.online}
                          onClick={() => openProfileModal(u)}
                        />
                        <button
                          type="button"
                          onClick={() => openProfileModal(u)}
                          style={{ flex: 1, minWidth: 0, textAlign: 'left' }}
                        >
                          <div className="font-bold text-sm truncate">
                            {u.display_name}, {calcAge(u.birth_year)}
                          </div>
                          <div className="text-xs text-muted truncate">
                            {score}% Match • {u.city}
                          </div>
                        </button>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => openDirectChatWith(u)}
                        >
                          Chat
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Matches Shortcut */}
              {matches.length > 0 && (
                <div className="card card-compact">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 10,
                    }}
                  >
                    <span className="font-bold text-sm">Tương hợp gần đây</span>
                    <button
                      type="button"
                      className="text-xs font-bold"
                      style={{ color: 'var(--primary)' }}
                      onClick={() => setActiveTab('chat')}
                    >
                      Mở chat
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: 10, overflowX: 'auto' }} className="hide-scrollbar">
                    {matches.slice(0, 5).map((m) => (
                      <button
                        key={m.match_id}
                        type="button"
                        onClick={() => {
                          setActiveTab('chat');
                          setChatMode('dm');
                          setActiveMatchId(m.match_id);
                        }}
                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 54 }}
                      >
                        <Avatar profile={m} size={44} online={formatPresence(m.last_seen).online} />
                        <span className="text-xs truncate" style={{ width: '100%' }}>
                          {m.display_name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {/* Mobile Floating Dark Pill Bottom Navigation (Reference Image Style!) */}
      <div className="mobile-pill-nav-wrap">
        <nav className="mobile-pill-nav" aria-label="Điều hướng di động">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                className={`pill-nav-btn ${active ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
                title={label}
                aria-label={label}
              >
                <Icon size={22} strokeWidth={active ? 2.4 : 1.9} />
                {id === 'chat' && totalUnread > 0 && (
                  <span className="pill-nav-badge">{totalUnread > 9 ? '9+' : totalUnread}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
