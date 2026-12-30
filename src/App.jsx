/* ==========================================================================
   App.jsx — Root Application Router & Global Modals Mount
   ========================================================================== */
import React from 'react';
import { Flame } from 'lucide-react';
import { ToastProvider } from './hooks/useToast';
import { AppProvider, useAppStore } from './hooks/useAppStore';
import { useTheme } from './hooks/useTheme';
import AppLayout from './layouts/AppLayout';
import ToastStack from './components/common/ToastStack';
import AuthPage from './pages/AuthPage';
import OnboardingPage from './pages/OnboardingPage';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import DiscoverPage from './pages/DiscoverPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';

// Global Interactive Modals
import ProfileDetailModal from './components/dating/ProfileDetailModal';
import MatchCelebrationModal from './components/dating/MatchCelebrationModal';
import IntroLikeModal from './components/dating/IntroLikeModal';
import StoryViewerModal from './components/feed/StoryViewerModal';
import CreatePostModal from './components/feed/CreatePostModal';
import CreateStoryModal from './components/feed/CreateStoryModal';
import CommentsModal from './components/feed/CommentsModal';
import SettingsModal from './components/modals/SettingsModal';
import FeedbackModal from './components/modals/FeedbackModal';
import ReportModal from './components/modals/ReportModal';
import PolicyModal from './components/modals/PolicyModal';

function AppRouter() {
  useTheme();
  const { booting, user, profile, editingProfile, activeTab } = useAppStore();

  if (booting) {
    return (
      <div className="auth-page">
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div className="brand-logo" style={{ width: 56, height: 56, borderRadius: 18 }}>
            <Flame size={28} fill="currentColor" />
          </div>
          <div className="brand-title" style={{ fontSize: 22 }}>
            VibeDate
          </div>
          <p className="text-sm text-muted">Đang khởi tạo không gian kết nối...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <>
        <AuthPage />
        <PolicyModal />
        <ToastStack />
      </>
    );
  }

  if (!profile.onboarded || editingProfile) {
    return (
      <>
        <OnboardingPage isEdit={Boolean(profile.onboarded)} />
        <ToastStack />
      </>
    );
  }

  return (
    <>
      <AppLayout>
        {activeTab === 'home' && <HomePage />}
        {activeTab === 'explore' && <ExplorePage />}
        {activeTab === 'discover' && <DiscoverPage />}
        {activeTab === 'chat' && <ChatPage />}
        {activeTab === 'profile' && <ProfilePage />}
      </AppLayout>

      {/* Modals */}
      <ProfileDetailModal />
      <MatchCelebrationModal />
      <IntroLikeModal />
      <StoryViewerModal />
      <CreatePostModal />
      <CreateStoryModal />
      <CommentsModal />
      <SettingsModal />
      <FeedbackModal />
      <ReportModal />
      <PolicyModal />
      <ToastStack />
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ToastProvider>
  );
}
