/* ==========================================================================
   useAppStore — Central Application State & Actions
   Coordinates Auth, Feed, Stories, Explore, Discover, Matches, Chat & Modals
   ========================================================================== */
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  apiAddPostComment,
  apiBlock,
  apiCreatePost,
  apiCreateStory,
  apiDeleteAccount,
  apiDeleteGlobalMessage,
  apiDeletePost,
  apiGetCurrentSession,
  apiGetDiscover,
  apiGetExploreProfiles,
  apiGetFeed,
  apiGetGlobalMessages,
  apiGetIncomingLikes,
  apiGetMatches,
  apiGetPublicProfile,
  apiLoadSchools,
  apiLogout,
  apiMarkStorySeen,
  apiQuickDemoLogin,
  apiRewindDemoSwipe,
  apiSaveProfile,
  apiSendGlobalMessage,
  apiStartDirectChat,
  apiSwipe,
  apiTogglePostLike,
  apiTogglePostSave,
  apiTouchLastSeen,
  apiUnmatch,
  detectRuntimeMode,
  isDemoMode,
} from '../services/api';
import { playNotifSound, sendBrowserNotification } from '../utils/sound';
import { useToast } from './useToast';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { toast } = useToast();

  // Core bootstrap & auth state
  const [booting, setBooting] = useState(true);
  const [demoMode, setDemoMode] = useState(true);
  const [schools, setSchools] = useState([]);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);

  // Navigation & Global Location Filter
  const [activeTab, setActiveTab] = useState('home'); // home | explore | discover | chat | profile
  const [cityFilter, setCityFilter] = useState('tat_ca'); // tat_ca | Huế | Đà Nẵng

  // Feature data
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [discoverQueue, setDiscoverQueue] = useState([]);
  const [lastSwipedProfile, setLastSwipedProfile] = useState(null);
  const [exploreUsers, setExploreUsers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [incomingLikes, setIncomingLikes] = useState([]);
  const [globalMessages, setGlobalMessages] = useState([]);
  const [activeMatchId, setActiveMatchId] = useState(null);
  const [chatMode, setChatMode] = useState('dm'); // dm | global

  // Modal states
  const [profileModalUser, setProfileModalUser] = useState(null);
  const [matchModalPartner, setMatchModalPartner] = useState(null);
  const [introLikeTarget, setIntroLikeTarget] = useState(null);
  const [storyViewerIndex, setStoryViewerIndex] = useState(null);
  const [commentsPostId, setCommentsPostId] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showCreateStory, setShowCreateStory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [reportTarget, setReportTarget] = useState(null); // null | { userId, label }
  const [showPolicy, setShowPolicy] = useState(false);

  const prevMatchesRef = useRef([]);

  const refreshFeed = useCallback(
    async (schoolList, knownProfiles = []) => {
      const mergedProfiles = knownProfiles.length
        ? knownProfiles
        : [profile, ...discoverQueue, ...exploreUsers, ...matches, ...incomingLikes].filter(Boolean);
      const data = await apiGetFeed(schoolList || schools, mergedProfiles);
      setPosts(data.posts);
      setStories(data.stories);
    },
    [schools, profile, discoverQueue, exploreUsers, matches, incomingLikes]
  );

  const refreshDiscover = useCallback(
    async (uid, city, schoolList) => {
      const targetUid = uid || user?.id;
      if (!targetUid) return;
      const list = await apiGetDiscover(targetUid, city ?? cityFilter, schoolList || schools);
      setDiscoverQueue(list);
    },
    [user?.id, cityFilter, schools]
  );

  const refreshExplore = useCallback(
    async (uid, schoolList) => {
      const targetUid = uid || user?.id;
      if (!targetUid) return;
      const list = await apiGetExploreProfiles(targetUid, schoolList || schools);
      setExploreUsers(list);
    },
    [user?.id, schools]
  );

  const refreshMatches = useCallback(
    async (uid, schoolList, notify = false) => {
      const targetUid = uid || user?.id;
      if (!targetUid) return;
      const [mList, likes] = await Promise.all([
        apiGetMatches(targetUid, schoolList || schools),
        apiGetIncomingLikes(targetUid, schoolList || schools),
      ]);
      if (notify && prevMatchesRef.current.length) {
        const prevMap = new Map(prevMatchesRef.current.map((m) => [m.match_id, m]));
        for (const m of mList) {
          const old = prevMap.get(m.match_id);
          if (!old) {
            playNotifSound('match');
            sendBrowserNotification({
              title: 'Tương hợp mới 🎉',
              body: `Bạn và ${m.display_name} đã match!`,
              onClick: () => setActiveTab('chat'),
            });
          } else if (
            m.last_message_at &&
            m.last_message_at !== old.last_message_at &&
            m.last_sender_id !== targetUid
          ) {
            playNotifSound('msg');
            sendBrowserNotification({
              title: m.display_name || 'Tin nhắn mới',
              body: m.last_message || 'Bạn có tin nhắn mới',
              onClick: () => {
                setActiveTab('chat');
                setChatMode('dm');
                setActiveMatchId(m.match_id);
              },
            });
          }
        }
      }
      prevMatchesRef.current = mList;
      setMatches(mList);
      setIncomingLikes(likes);
    },
    [user?.id, schools]
  );

  const refreshGlobalMessages = useCallback(async () => {
    try {
      const list = await apiGetGlobalMessages();
      setGlobalMessages(list);
    } catch {
      // Sảnh chung table may not be enabled in live SQL yet
    }
  }, []);

  const hydrateSession = useCallback(
    async (loadedSchools) => {
      const schoolList = loadedSchools || schools;
      const sess = await apiGetCurrentSession();
      if (!sess) {
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        return false;
      }
      if (!sess.profile || sess.profile.locked) {
        await apiLogout();
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        toast(
          sess.profile?.locked
            ? 'Tài khoản này đã bị khóa bởi Quản trị viên.'
            : 'Không tải được hồ sơ người dùng.',
          'bad'
        );
        return false;
      }
      setUser(sess.user);
      setProfile(sess.profile);
      setIsAdmin(sess.isAdmin);
      if (sess.profile.onboarded) {
        const [discList, expList, mList, likes] = await Promise.all([
          apiGetDiscover(sess.user.id, cityFilter, schoolList),
          apiGetExploreProfiles(sess.user.id, schoolList),
          apiGetMatches(sess.user.id, schoolList),
          apiGetIncomingLikes(sess.user.id, schoolList),
        ]);
        setDiscoverQueue(discList);
        setExploreUsers(expList);
        prevMatchesRef.current = mList;
        setMatches(mList);
        setIncomingLikes(likes);
        await Promise.all([
          refreshFeed(schoolList, [sess.profile, ...discList, ...expList, ...mList, ...likes]),
          refreshGlobalMessages(),
        ]);
      }
      return true;
    },
    [schools, cityFilter, refreshFeed, refreshDiscover, refreshExplore, refreshMatches, refreshGlobalMessages]
  );

  // Initial Boot
  useEffect(() => {
    let mounted = true;
    (async () => {
      const demo = await detectRuntimeMode();
      if (!mounted) return;
      setDemoMode(demo);
      let loadedSchools = [];
      try {
        loadedSchools = await apiLoadSchools();
      } catch {}
      if (!mounted) return;
      setSchools(loadedSchools);
      try {
        await hydrateSession(loadedSchools);
      } catch {}
      if (mounted) setBooting(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Re-fetch Discover when city filter changes
  useEffect(() => {
    if (user?.id && profile?.onboarded) {
      refreshDiscover(user.id, cityFilter, schools);
    }
  }, [cityFilter]);

  // Presence heartbeat & periodic polling (8s in live mode)
  useEffect(() => {
    if (!user?.id || !profile?.onboarded) return;
    apiTouchLastSeen(user.id);
    const presenceId = setInterval(() => {
      if (document.visibilityState === 'visible') apiTouchLastSeen(user.id);
    }, 120000);

    let pollId = null;
    if (!isDemoMode()) {
      pollId = setInterval(() => {
        if (document.visibilityState === 'visible') {
          refreshMatches(user.id, schools, true);
          if (activeTab === 'chat' && chatMode === 'global') refreshGlobalMessages();
        }
      }, 8000);
    }
    return () => {
      clearInterval(presenceId);
      if (pollId) clearInterval(pollId);
    };
  }, [user?.id, profile?.onboarded, activeTab, chatMode, schools]);

  // Document title unread badge
  const totalUnread =
    matches.reduce((sum, m) => sum + Number(m.unread_count || 0), 0) + incomingLikes.length;

  useEffect(() => {
    document.title =
      totalUnread > 0
        ? `(${totalUnread}) VibeDate — Giao lưu kết nối`
        : 'VibeDate — Giao lưu kết nối Huế & Đà Nẵng';
  }, [totalUnread]);

  // -------------------- Actions --------------------
  const quickDemoEnter = useCallback(async () => {
    await apiQuickDemoLogin();
    await hydrateSession(schools);
    toast('Chào mừng bạn đến với VibeDate (Chế độ Demo)! 💜', 'ok');
  }, [hydrateSession, schools, toast]);

  const saveProfile = useCallback(
    async (payload, albumItems) => {
      const updated = await apiSaveProfile(user.id, profile, payload, albumItems);
      setProfile(updated);
      setEditingProfile(false);
      await Promise.all([
        refreshFeed(schools),
        refreshDiscover(user.id, cityFilter, schools),
        refreshExplore(user.id, schools),
        refreshMatches(user.id, schools, false),
        refreshGlobalMessages(),
      ]);
      toast('Đã cập nhật hồ sơ thành công!', 'ok');
    },
    [user?.id, profile, schools, cityFilter, refreshFeed, refreshDiscover, refreshExplore, refreshMatches, refreshGlobalMessages, toast]
  );

  const swipeUser = useCallback(
    async (target, liked, { intro = null, superLike = false } = {}) => {
      const targetId = target?.id || target?.swiper_id || target?.partner_id;
      if (!user?.id || !targetId) return;
      try {
        const res = await apiSwipe(user.id, targetId, liked, intro, superLike);
        setLastSwipedProfile({ ...target, id: targetId });
        setDiscoverQueue((prev) => prev.filter((p) => p.id !== targetId));
        setExploreUsers((prev) => prev.filter((p) => p.id !== targetId));
        setIncomingLikes((prev) => prev.filter((p) => p.swiper_id !== targetId && p.id !== targetId));
        if (res?.matched) {
          playNotifSound('match');
          await refreshMatches(user.id, schools, false);
          setMatchModalPartner({ ...target, id: targetId, match_id: res.match_id });
        } else if (liked && intro) {
          toast(`Đã gửi Thích & lời chào tới ${target.display_name}! 💌`, 'ok');
        } else if (superLike) {
          toast(`Đã gửi Super Like tới ${target.display_name}! ⭐`, 'ok');
        } else if (liked) {
          toast(`Đã thích ${target.display_name} 💜`, 'ok');
        }
      } catch (err) {
        toast(err.message || 'Không thực hiện được thao tác.', 'bad');
      }
    },
    [user?.id, schools, refreshMatches, toast]
  );

  const rewindLastSwipe = useCallback(async () => {
    if (!lastSwipedProfile || !user?.id) {
      toast('Chưa có lượt vuốt nào để hoàn tác.');
      return;
    }
    await apiRewindDemoSwipe(user.id, lastSwipedProfile.id);
    setDiscoverQueue((prev) => [lastSwipedProfile, ...prev.filter((p) => p.id !== lastSwipedProfile.id)]);
    setLastSwipedProfile(null);
    toast('Đã hoàn tác hồ sơ trước đó ↺', 'ok');
  }, [lastSwipedProfile, user?.id, toast]);

  const openDirectChatWith = useCallback(
    async (target) => {
      const targetId = target?.id || target?.partner_id || target?.swiper_id;
      if (!user?.id || !targetId) return;
      try {
        const res = await apiStartDirectChat(user.id, targetId);
        await refreshMatches(user.id, schools, false);
        setActiveTab('chat');
        setChatMode('dm');
        setActiveMatchId(res.match_id);
        setProfileModalUser(null);
        setMatchModalPartner(null);
      } catch (err) {
        toast(err.message || 'Không mở được cuộc trò chuyện.', 'bad');
      }
    },
    [user?.id, schools, refreshMatches, toast]
  );

  const openProfileModal = useCallback(
    async (targetUser) => {
      if (!targetUser) return;
      const uid = targetUser.id || targetUser.partner_id || targetUser.swiper_id;
      const normalized = { ...targetUser, id: uid };
      setProfileModalUser(normalized);
      if (uid) {
        const full = await apiGetPublicProfile(uid, schools);
        if (full) {
          setProfileModalUser((prev) => (prev ? { ...prev, ...full, id: uid } : { ...full, id: uid }));
        }
      }
    },
    [schools]
  );

  const togglePostLike = useCallback(
    async (postId) => {
      if (!user?.id) return;
      await apiTogglePostLike(user.id, postId);
      await refreshFeed(schools);
    },
    [user?.id, schools, refreshFeed]
  );

  const togglePostSave = useCallback(
    async (postId) => {
      if (!user?.id) return;
      await apiTogglePostSave(user.id, postId);
      await refreshFeed(schools);
    },
    [user?.id, schools, refreshFeed]
  );

  const addPostComment = useCallback(
    async (postId, content) => {
      if (!user?.id || !content.trim()) return;
      await apiAddPostComment(user.id, profile, postId, content);
      await refreshFeed(schools);
    },
    [user?.id, profile, schools, refreshFeed]
  );

  const createPost = useCallback(
    async (payload) => {
      if (!user?.id) return;
      await apiCreatePost(user.id, profile, payload);
      await refreshFeed(schools);
      setShowCreatePost(false);
      toast('Đã đăng bài viết mới! ✨', 'ok');
    },
    [user?.id, profile, schools, refreshFeed, toast]
  );

  const deletePost = useCallback(
    async (postId) => {
      if (!user?.id) return;
      await apiDeletePost(user.id, postId);
      await refreshFeed(schools);
      toast('Đã xóa bài viết.');
    },
    [user?.id, schools, refreshFeed, toast]
  );

  const createStory = useCallback(
    async (payload) => {
      if (!user?.id) return;
      await apiCreateStory(user.id, profile, payload);
      await refreshFeed(schools);
      setShowCreateStory(false);
      toast('Đã đăng Story mới! 🌟', 'ok');
    },
    [user?.id, profile, schools, refreshFeed, toast]
  );

  const markStorySeen = useCallback(
    async (storyId) => {
      await apiMarkStorySeen(storyId);
      setStories((prev) => prev.map((s) => (s.id === storyId ? { ...s, seen: true } : s)));
    },
    []
  );

  const sendGlobalMessage = useCallback(
    async (content, isAnon, replyToId) => {
      if (!user?.id) return;
      await apiSendGlobalMessage(user.id, profile, content, isAnon, replyToId, schools);
      await refreshGlobalMessages();
    },
    [user?.id, profile, schools, refreshGlobalMessages]
  );

  const deleteGlobalMessage = useCallback(
    async (id) => {
      await apiDeleteGlobalMessage(id);
      await refreshGlobalMessages();
    },
    [refreshGlobalMessages]
  );

  const unmatchConversation = useCallback(
    async (matchId) => {
      await apiUnmatch(matchId);
      if (activeMatchId === matchId) setActiveMatchId(null);
      await refreshMatches(user.id, schools, false);
      toast('Đã hủy tương hợp.');
    },
    [activeMatchId, user?.id, schools, refreshMatches, toast]
  );

  const blockUser = useCallback(
    async (targetId) => {
      await apiBlock(user.id, targetId);
      setActiveMatchId(null);
      await Promise.all([
        refreshMatches(user.id, schools, false),
        refreshDiscover(user.id, cityFilter, schools),
        refreshExplore(user.id, schools),
      ]);
      toast('Đã chặn người dùng.');
    },
    [user?.id, schools, cityFilter, refreshMatches, refreshDiscover, refreshExplore, toast]
  );

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setActiveMatchId(null);
    setShowSettings(false);
    toast('Đã đăng xuất.');
  }, [toast]);

  const deleteAccount = useCallback(async () => {
    await apiDeleteAccount(user.id);
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setShowSettings(false);
    toast('Đã xóa tài khoản vĩnh viễn.', 'ok');
  }, [user?.id, toast]);

  const value = {
    booting,
    demoMode,
    schools,
    user,
    profile,
    isAdmin,
    editingProfile,
    setEditingProfile,
    activeTab,
    setActiveTab,
    cityFilter,
    setCityFilter,
    posts,
    stories,
    discoverQueue,
    lastSwipedProfile,
    exploreUsers,
    matches,
    incomingLikes,
    globalMessages,
    activeMatchId,
    setActiveMatchId,
    chatMode,
    setChatMode,
    totalUnread,
    // Modals
    profileModalUser,
    setProfileModalUser,
    openProfileModal,
    matchModalPartner,
    setMatchModalPartner,
    introLikeTarget,
    setIntroLikeTarget,
    storyViewerIndex,
    setStoryViewerIndex,
    commentsPostId,
    setCommentsPostId,
    showCreatePost,
    setShowCreatePost,
    showCreateStory,
    setShowCreateStory,
    showSettings,
    setShowSettings,
    showFeedback,
    setShowFeedback,
    reportTarget,
    setReportTarget,
    showPolicy,
    setShowPolicy,
    // Actions
    hydrateSession,
    quickDemoEnter,
    saveProfile,
    refreshFeed,
    refreshDiscover,
    refreshExplore,
    refreshMatches,
    refreshGlobalMessages,
    swipeUser,
    rewindLastSwipe,
    openDirectChatWith,
    togglePostLike,
    togglePostSave,
    addPostComment,
    createPost,
    deletePost,
    createStory,
    markStorySeen,
    sendGlobalMessage,
    deleteGlobalMessage,
    unmatchConversation,
    blockUser,
    logout,
    deleteAccount,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
