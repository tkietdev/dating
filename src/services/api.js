/* ==========================================================================
   Unified Application Service Layer
   - Automatically detects if /api/* backend (Vercel or Vite local middleware)
     is live and responding with JSON.
   - Falls back smoothly to local Demo Mode (?demo=1 or no /api backend).
   - 100% aligned with lib/supabase-api.js allowlist & supabase/*.sql RPCs.
   ========================================================================== */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../utils/constants';
import { getSchoolName } from '../utils/formatters';
import { createSupabaseProxyClient } from './supabaseProxy';
import { loadDemoDB, saveDemoDB } from './demoStore';

const sb = createSupabaseProxyClient();
const LIVE_SOCIAL_KEY = 'vibedate_live_social_v1';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let runtimeDemoMode = null;
let demoOtpCode = null;

export function isUuid(value) {
  return UUID_RE.test(String(value || ''));
}

function isConfiguredForLive() {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_URL.includes('YOUR-PROJECT') &&
    !SUPABASE_ANON_KEY.includes('YOUR-PUBLISHABLE-KEY')
  );
}

function loadLiveSocialStore() {
  try {
    const raw = localStorage.getItem(LIVE_SOCIAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        posts: Array.isArray(parsed.posts) ? parsed.posts : [],
        stories: Array.isArray(parsed.stories) ? parsed.stories : [],
      };
    }
  } catch {}
  return { posts: [], stories: [] };
}

function saveLiveSocialStore(store) {
  try {
    localStorage.setItem(LIVE_SOCIAL_KEY, JSON.stringify(store));
  } catch {}
}

export async function detectRuntimeMode() {
  if (runtimeDemoMode !== null) return runtimeDemoMode;
  const forceDemo =
    import.meta.env.VITE_DEMO_MODE === 'true' ||
    new URLSearchParams(window.location.search).get('demo') === '1';
  if (forceDemo || !isConfiguredForLive()) {
    runtimeDemoMode = true;
    return true;
  }
  try {
    const res = await fetch('/api/auth/user', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    const ct = res.headers.get('content-type') || '';
    // If running static preview without /api backend, server returns 404 or non-JSON
    if (res.status === 404 || !ct.includes('application/json')) {
      runtimeDemoMode = true;
    } else {
      runtimeDemoMode = false;
    }
  } catch {
    runtimeDemoMode = true;
  }
  return runtimeDemoMode;
}

export function isDemoMode() {
  return runtimeDemoMode !== false;
}

// -------------------- Schools --------------------
export async function apiLoadSchools() {
  if (isDemoMode()) return loadDemoDB().schools;
  const { data, error } = await sb.from('schools').select('*').order('city').order('name');
  if (error) throw error;
  return data || [];
}

// -------------------- Session & Auth --------------------
export async function apiGetCurrentSession() {
  if (isDemoMode()) {
    const db = loadDemoDB();
    if (!db.currentUserId) return null;
    const profile = db.profiles.find((x) => x.id === db.currentUserId);
    if (!profile) return null;
    return { user: { id: profile.id, email: profile.email }, profile, isAdmin: true };
  }
  const {
    data: { user },
    error: authErr,
  } = await sb.auth.getUser();
  if (authErr || !user) return null;
  const [{ data: profile, error: profErr }, { data: isAdmin }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', user.id).single(),
    sb.rpc('is_admin'),
  ]);
  if (profErr && !profile) return { user, profile: null, isAdmin: false };
  return { user, profile, isAdmin: isAdmin === true };
}

export async function apiSendOtp(email, allowCreate = true) {
  if (isDemoMode()) {
    demoOtpCode = String(Math.floor(100000 + Math.random() * 900000));
    return { demoCode: demoOtpCode };
  }
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: allowCreate },
  });
  if (error) throw error;
  return {};
}

export async function apiVerifyOtp(email, code, defaultCity = 'Đà Nẵng') {
  if (isDemoMode()) {
    if (code !== demoOtpCode) throw new Error('Mã xác thực chưa đúng.');
    const db = loadDemoDB();
    let p = db.profiles.find((x) => x.email === email);
    if (p && p.locked) throw new Error('Tài khoản này đã bị khóa.');
    if (!p) {
      p = {
        id: 'me-' + Date.now(),
        email,
        school_domain: null,
        display_name: '',
        birth_year: 2005,
        gender: 'nu',
        seeking: 'tat_ca',
        city: defaultCity,
        major: '',
        year_of_study: 2,
        height_cm: null,
        bio: '',
        interests: [],
        avatar_url: null,
        photos: [],
        verified: true,
        age_ok: true,
        onboarded: false,
        approved: true,
        locked: false,
        last_seen: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
      db.profiles.push(p);
      db.swipes.forEach((sw) => {
        if (sw.target_id === 'me') sw.target_id = p.id;
      });
    }
    p.age_ok = true;
    db.currentUserId = p.id;
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' });
  if (error) throw new Error(error.message || 'Mã sai hoặc đã hết hạn.');
  const r = await sb.rpc('confirm_age');
  if (r.error) throw r.error;
}

export async function apiQuickDemoLogin() {
  const db = loadDemoDB();
  let me = db.profiles.find((p) => p.id === 'me-demo');
  if (!me) {
    me = {
      id: 'me-demo',
      email: 'minhanh.sv@gmail.com',
      username: 'minhanh.sv',
      school_domain: 'sv1.dut.udn.vn',
      display_name: 'Minh Anh',
      birth_year: 2005,
      gender: 'nu',
      seeking: 'tat_ca',
      city: 'Đà Nẵng',
      major: 'Công nghệ thông tin',
      year_of_study: 3,
      height_cm: 165,
      verified: true,
      bio: 'Sinh viên Bách khoa Đà Nẵng, thích cà phê muối, chụp ảnh film và tìm bạn hợp tần số 💜✨',
      interests: ['Cà phê', 'Chụp ảnh', 'Âm nhạc', 'Du lịch', 'Code'],
      avatar_url:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=80',
      photos: [
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
      ],
      age_ok: true,
      onboarded: true,
      approved: true,
      locked: false,
      last_seen: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    db.profiles.push(me);
    db.swipes.forEach((sw) => {
      if (sw.target_id === 'me') sw.target_id = me.id;
    });
    if (!db.matches.length) {
      const mId = db.nextMatchId++;
      const [a, b] = [me.id, 'demo-2'].sort();
      db.matches.push({
        id: mId,
        user_a: a,
        user_b: b,
        created_at: new Date(Date.now() - 3600000).toISOString(),
      });
      db.messages.push({
        id: db.nextMsgId++,
        match_id: mId,
        sender_id: 'demo-2',
        content: 'Chào Minh Anh! Thấy bạn cũng học IT và mê cà phê giống mình nè ☕😊',
        read_at: null,
        created_at: new Date(Date.now() - 1800000).toISOString(),
      });
    }
  }
  db.currentUserId = me.id;
  saveDemoDB(db);
  return apiGetCurrentSession();
}

export async function apiTouchLastSeen(userId) {
  if (isDemoMode()) {
    if (!userId) return;
    const db = loadDemoDB();
    const p = db.profiles.find((x) => x.id === userId);
    if (p) {
      p.last_seen = new Date().toISOString();
      saveDemoDB(db);
    }
    return;
  }
  try {
    await sb.rpc('touch_last_seen');
  } catch {}
}

export async function apiSaveProfile(userId, currentProfile, payload, albumItems) {
  const kept = albumItems.slice(0, 4);
  if (isDemoMode()) {
    const db = loadDemoDB();
    const p = db.profiles.find((x) => x.id === userId);
    if (!p) throw new Error('Không tìm thấy hồ sơ.');
    const urls = kept.map((it) => it.dataUrl || it.url).filter(Boolean);
    Object.assign(p, payload, {
      photos: urls,
      avatar_url: urls[0] || p.avatar_url || null,
      onboarded: true,
      age_ok: true,
      last_seen: new Date().toISOString(),
    });
    saveDemoDB(db);
    return { ...p };
  }

  // Upload new files to Supabase Storage bucket `avatars` via /api/storage/upload
  const finalUrls = [];
  for (let i = 0; i < kept.length; i++) {
    const item = kept[i];
    if (item.file) {
      const path = `${userId}/photo_${Date.now()}_${i}.jpg`;
      const { error: upErr } = await sb.storage.from('avatars').upload(path, item.file, { upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = sb.storage.from('avatars').getPublicUrl(path);
      finalUrls.push(pub.publicUrl);
    } else if (item.url) {
      finalUrls.push(item.url);
    }
  }

  const avatar_url = finalUrls[0] || currentProfile?.avatar_url || null;
  const fullUpdate = {
    ...payload,
    avatar_url,
    photos: finalUrls,
    onboarded: true,
    last_seen: new Date().toISOString(),
  };

  let res = await sb.from('profiles').update(fullUpdate).eq('id', userId).select().single();
  if (!res.error) return res.data;

  // Fallback 1: if upgrade-album-presence.sql (photos) hasn't been run
  const withoutPhotos = { ...fullUpdate };
  delete withoutPhotos.photos;
  res = await sb.from('profiles').update(withoutPhotos).eq('id', userId).select().single();
  if (!res.error) return res.data;

  // Fallback 2: if upgrade-height.sql (height_cm) hasn't been run
  const withoutHeight = { ...withoutPhotos };
  delete withoutHeight.height_cm;
  res = await sb.from('profiles').update(withoutHeight).eq('id', userId).select().single();
  if (res.error) throw res.error;
  return res.data;
}

// -------------------- Discover & Explore --------------------
export async function apiGetDiscover(userId, city = 'tat_ca', schools = []) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const me = db.profiles.find((x) => x.id === userId);
    if (!me) return [];
    const swipedIds = new Set(db.swipes.filter((s) => s.swiper_id === me.id).map((s) => s.target_id));
    const blockedIds = new Set(
      db.blocks
        .filter((b) => b.blocker_id === me.id || b.blocked_id === me.id)
        .flatMap((b) => [b.blocker_id, b.blocked_id])
    );
    return db.profiles
      .filter((p) => p.id !== me.id && p.onboarded && !p.locked)
      .filter((p) => !swipedIds.has(p.id) && !blockedIds.has(p.id))
      .filter((p) => city === 'tat_ca' || p.city === city)
      .map((p) => ({ ...p, school_name: getSchoolName(p.school_domain, schools) }));
  }
  const { data, error } = await sb.rpc('get_discover_profiles', {
    p_city: city === 'tat_ca' ? null : city,
    p_limit: 50,
  });
  if (error) throw error;
  return data || [];
}

export async function apiGetExploreProfiles(userId, schools = []) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const blockedIds = new Set(
      db.blocks
        .filter((b) => b.blocker_id === userId || b.blocked_id === userId)
        .flatMap((b) => [b.blocker_id, b.blocked_id])
    );
    return db.profiles
      .filter((p) => p.id !== userId && p.onboarded && !p.locked && !blockedIds.has(p.id))
      .map((p) => ({ ...p, school_name: getSchoolName(p.school_domain, schools) }));
  }
  return apiGetDiscover(userId, 'tat_ca', schools);
}

export async function apiSwipe(userId, targetId, liked, intro = null, superLike = false) {
  const cleanIntro =
    liked && intro
      ? intro.trim().slice(0, 300)
      : superLike
        ? '⭐ Đã gửi Super Like cho bạn!'
        : null;

  if (isDemoMode()) {
    const db = loadDemoDB();
    db.swipes = db.swipes.filter((s) => !(s.swiper_id === userId && s.target_id === targetId));
    db.swipes.push({
      swiper_id: userId,
      target_id: targetId,
      liked,
      super_like: Boolean(superLike),
      intro_message: cleanIntro,
      created_at: new Date().toISOString(),
    });
    let matched = false;
    let match_id = null;
    if (liked) {
      const otherSwipe = db.swipes.find(
        (s) => s.swiper_id === targetId && s.target_id === userId && s.liked
      );
      if (otherSwipe || superLike) {
        const [a, b] = [userId, targetId].sort();
        let m = db.matches.find((x) => x.user_a === a && x.user_b === b);
        const isNew = !m;
        if (!m) {
          m = { id: db.nextMatchId++, user_a: a, user_b: b, created_at: new Date().toISOString() };
          db.matches.push(m);
        }
        if (isNew) {
          if (otherSwipe?.intro_message) {
            db.messages.push({
              id: db.nextMsgId++,
              match_id: m.id,
              sender_id: targetId,
              content: otherSwipe.intro_message,
              read_at: null,
              created_at: new Date().toISOString(),
            });
          }
          if (cleanIntro) {
            db.messages.push({
              id: db.nextMsgId++,
              match_id: m.id,
              sender_id: userId,
              content: cleanIntro,
              read_at: null,
              created_at: new Date().toISOString(),
            });
          }
        }
        matched = true;
        match_id = m.id;
      }
    }
    saveDemoDB(db);
    return { matched, match_id };
  }

  if (!isUuid(targetId)) {
    throw new Error('ID hồ sơ không hợp lệ cho chế độ Live.');
  }

  const res = await sb.rpc('swipe_user', {
    p_target: targetId,
    p_liked: liked,
    p_intro: cleanIntro,
  });
  if (!res.error) return res.data;

  // Fallback for older schema.sql where swipe_user only takes (p_target, p_liked)
  const retry = await sb.rpc('swipe_user', {
    p_target: targetId,
    p_liked: liked,
  });
  if (retry.error) throw retry.error;
  return retry.data;
}

export async function apiRewindDemoSwipe(userId, targetId) {
  if (!isDemoMode()) return;
  const db = loadDemoDB();
  db.swipes = db.swipes.filter((s) => !(s.swiper_id === userId && s.target_id === targetId));
  saveDemoDB(db);
}

// -------------------- Social Feed & Stories (Instagram Layer) --------------------
// Demo Mode: backed by demoStore.js with full demo profiles/posts/stories.
// Live Mode: backed by LIVE_SOCIAL_KEY using ONLY real Supabase profiles (valid UUIDs)
//            so clicking any author/profile/chat button calls real Supabase RPCs safely.
export async function apiGetFeed(schools = [], knownProfiles = []) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const profileMap = new Map(db.profiles.map((p) => [p.id, p]));
    const enrichAuthor = (uid) => {
      const p = profileMap.get(uid);
      if (!p) return { id: uid, display_name: 'Sinh viên', city: 'Đà Nẵng', school_name: 'Sinh viên Miền Trung' };
      return { ...p, school_name: getSchoolName(p.school_domain, schools) };
    };
    const posts = [...(db.posts || [])]
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      .map((post) => ({
        ...post,
        author: enrichAuthor(post.user_id),
        comments: (post.comments || []).map((c) => ({
          ...c,
          author: enrichAuthor(c.user_id),
        })),
      }));
    const stories = [...(db.stories || [])]
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      .map((st) => ({
        ...st,
        author: enrichAuthor(st.user_id),
      }));
    return { posts, stories };
  }

  // Live Mode: enrich from real Supabase profiles (me + discover + matches)
  const store = loadLiveSocialStore();
  const profileMap = new Map();
  knownProfiles.filter(Boolean).forEach((p) => {
    const uid = p.id || p.partner_id || p.swiper_id;
    if (uid) {
      profileMap.set(uid, {
        ...p,
        id: uid,
        school_name: p.school_name || getSchoolName(p.school_domain, schools),
      });
    }
  });

  const enrichLiveAuthor = (uid, snapshot) => {
    const found = profileMap.get(uid);
    if (found) return found;
    if (snapshot) return { ...snapshot, id: uid };
    return { id: uid, display_name: 'Sinh viên', city: 'Huế & Đà Nẵng', school_name: 'Sinh viên Miền Trung' };
  };

  const posts = [...store.posts]
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .map((post) => ({
      ...post,
      author: enrichLiveAuthor(post.user_id, post.author_snapshot),
      comments: (post.comments || []).map((c) => ({
        ...c,
        author: enrichLiveAuthor(c.user_id, c.author_snapshot),
      })),
    }));

  // Live stories: user's created stories + auto-surfaced photo moments from real matched/discover students
  const realPhotoStories = knownProfiles
    .filter((p) => p && (p.avatar_url || (Array.isArray(p.photos) && p.photos.length)))
    .filter((p) => !store.stories.some((s) => s.user_id === (p.id || p.partner_id)))
    .slice(0, 8)
    .map((p) => {
      const uid = p.id || p.partner_id;
      const photo = (Array.isArray(p.photos) && p.photos[0]) || p.avatar_url;
      return {
        id: `live-profile-story-${uid}`,
        user_id: uid,
        media_url: photo,
        caption: p.bio || `${p.display_name || 'Sinh viên'} • ${p.school_name || p.city || ''}`,
        created_at: p.last_seen || p.created_at || new Date().toISOString(),
        seen: false,
        author: enrichLiveAuthor(uid, p),
      };
    });

  const stories = [
    ...store.stories.map((st) => ({
      ...st,
      author: enrichLiveAuthor(st.user_id, st.author_snapshot),
    })),
    ...realPhotoStories,
  ];

  return { posts, stories };
}

export async function apiCreatePost(
  userId,
  profile,
  { media_url, media_type = 'image', caption, location, vibe, tags }
) {
  const post = {
    id: 'post-' + Date.now(),
    user_id: userId,
    author_snapshot: profile
      ? {
          id: userId,
          display_name: profile.display_name,
          avatar_url: profile.avatar_url,
          city: profile.city,
          school_domain: profile.school_domain,
          school_name: profile.school_name,
        }
      : null,
    media_type,
    media_url,
    caption: caption.trim(),
    location: location?.trim() || profile?.city || 'Đà Nẵng',
    vibe: vibe || '✨ Khoảnh khắc',
    tags: tags || [],
    likes: [],
    saved_by: [],
    comments: [],
    created_at: new Date().toISOString(),
  };

  if (isDemoMode()) {
    const db = loadDemoDB();
    db.posts.unshift(post);
    saveDemoDB(db);
    return post;
  }

  const store = loadLiveSocialStore();
  store.posts.unshift(post);
  saveLiveSocialStore(store);
  return post;
}

export async function apiTogglePostLike(userId, postId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const post = db.posts.find((p) => p.id === postId);
    if (!post) return;
    const idx = post.likes.indexOf(userId);
    if (idx >= 0) post.likes.splice(idx, 1);
    else post.likes.push(userId);
    saveDemoDB(db);
    return;
  }
  const store = loadLiveSocialStore();
  const post = store.posts.find((p) => p.id === postId);
  if (!post) return;
  const idx = post.likes.indexOf(userId);
  if (idx >= 0) post.likes.splice(idx, 1);
  else post.likes.push(userId);
  saveLiveSocialStore(store);
}

export async function apiTogglePostSave(userId, postId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const post = db.posts.find((p) => p.id === postId);
    if (!post) return;
    if (!Array.isArray(post.saved_by)) post.saved_by = [];
    const idx = post.saved_by.indexOf(userId);
    if (idx >= 0) post.saved_by.splice(idx, 1);
    else post.saved_by.push(userId);
    saveDemoDB(db);
    return;
  }
  const store = loadLiveSocialStore();
  const post = store.posts.find((p) => p.id === postId);
  if (!post) return;
  if (!Array.isArray(post.saved_by)) post.saved_by = [];
  const idx = post.saved_by.indexOf(userId);
  if (idx >= 0) post.saved_by.splice(idx, 1);
  else post.saved_by.push(userId);
  saveLiveSocialStore(store);
}

export async function apiAddPostComment(userId, profile, postId, content) {
  const comment = {
    id: 'c-' + Date.now(),
    user_id: userId,
    author_snapshot: profile
      ? { id: userId, display_name: profile.display_name, avatar_url: profile.avatar_url }
      : null,
    content: content.trim(),
    created_at: new Date().toISOString(),
  };

  if (isDemoMode()) {
    const db = loadDemoDB();
    const post = db.posts.find((p) => p.id === postId);
    if (!post) return;
    post.comments.push(comment);
    saveDemoDB(db);
    return;
  }

  const store = loadLiveSocialStore();
  const post = store.posts.find((p) => p.id === postId);
  if (!post) return;
  post.comments.push(comment);
  saveLiveSocialStore(store);
}

export async function apiDeletePost(userId, postId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.posts = db.posts.filter((p) => !(p.id === postId && p.user_id === userId));
    saveDemoDB(db);
    return;
  }
  const store = loadLiveSocialStore();
  store.posts = store.posts.filter((p) => !(p.id === postId && p.user_id === userId));
  saveLiveSocialStore(store);
}

export async function apiCreateStory(userId, profile, { media_url, caption }) {
  const story = {
    id: 'story-' + Date.now(),
    user_id: userId,
    author_snapshot: profile
      ? {
          id: userId,
          display_name: profile.display_name,
          avatar_url: profile.avatar_url,
          city: profile.city,
        }
      : null,
    media_url,
    caption: caption?.trim() || '',
    created_at: new Date().toISOString(),
    seen: false,
  };
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.stories.unshift(story);
    saveDemoDB(db);
    return;
  }
  const store = loadLiveSocialStore();
  store.stories.unshift(story);
  saveLiveSocialStore(store);
}

export async function apiMarkStorySeen(storyId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const st = db.stories.find((s) => s.id === storyId);
    if (st) {
      st.seen = true;
      saveDemoDB(db);
    }
    return;
  }
  const store = loadLiveSocialStore();
  const st = store.stories.find((s) => s.id === storyId);
  if (st) {
    st.seen = true;
    saveLiveSocialStore(store);
  }
}

// -------------------- Matches, Likes & Chat --------------------
export async function apiGetIncomingLikes(userId, schools = []) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const mySwiped = new Set(db.swipes.filter((s) => s.swiper_id === userId).map((s) => s.target_id));
    const matchedIds = new Set(
      db.matches
        .filter((m) => m.user_a === userId || m.user_b === userId)
        .map((m) => (m.user_a === userId ? m.user_b : m.user_a))
    );
    return db.swipes
      .filter((s) => s.target_id === userId && s.liked && !mySwiped.has(s.swiper_id) && !matchedIds.has(s.swiper_id))
      .map((s) => {
        const p = db.profiles.find((x) => x.id === s.swiper_id);
        if (!p || p.locked) return null;
        return {
          ...p,
          id: p.id,
          swiper_id: p.id,
          school_name: getSchoolName(p.school_domain, schools),
          intro_message: s.intro_message || null,
          super_like: Boolean(s.super_like),
          liked_at: s.created_at || new Date().toISOString(),
        };
      })
      .filter(Boolean);
  }
  const { data, error } = await sb.rpc('get_incoming_likes');
  if (error) return [];
  return (data || []).map((row) => ({
    ...row,
    id: row.swiper_id,
  }));
}

export async function apiStartDirectChat(userId, targetId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    if (!db.swipes.some((s) => s.swiper_id === userId && s.target_id === targetId)) {
      db.swipes.push({
        swiper_id: userId,
        target_id: targetId,
        liked: true,
        created_at: new Date().toISOString(),
      });
    }
    const [a, b] = [userId, targetId].sort();
    let m = db.matches.find((x) => x.user_a === a && x.user_b === b);
    if (!m) {
      m = { id: db.nextMatchId++, user_a: a, user_b: b, created_at: new Date().toISOString() };
      db.matches.push(m);
      const otherSwipe = db.swipes.find(
        (s) => s.swiper_id === targetId && s.target_id === userId && s.liked && s.intro_message
      );
      if (otherSwipe) {
        db.messages.push({
          id: db.nextMsgId++,
          match_id: m.id,
          sender_id: targetId,
          content: otherSwipe.intro_message,
          read_at: null,
          created_at: new Date().toISOString(),
        });
      }
    }
    saveDemoDB(db);
    return { match_id: m.id };
  }
  if (!isUuid(targetId)) {
    throw new Error('Không thể nhắn tin với hồ sơ không có ID hợp lệ.');
  }
  const { data, error } = await sb.rpc('start_direct_chat', { p_target: targetId });
  if (error) throw error;
  return data;
}

export async function apiGetMatches(userId, schools = []) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    return db.matches
      .filter((m) => m.user_a === userId || m.user_b === userId)
      .map((m) => {
        const pid = m.user_a === userId ? m.user_b : m.user_a;
        const p = db.profiles.find((x) => x.id === pid);
        if (!p || p.locked) return null;
        const msgs = db.messages
          .filter((x) => x.match_id === m.id)
          .sort((a, b) => a.created_at.localeCompare(b.created_at));
        const last = msgs[msgs.length - 1];
        const unread = msgs.filter((x) => x.sender_id !== userId && !x.read_at).length;
        return {
          match_id: m.id,
          matched_at: m.created_at,
          id: p.id,
          partner_id: p.id,
          display_name: p.display_name,
          birth_year: p.birth_year,
          city: p.city,
          school_name: getSchoolName(p.school_domain, schools),
          major: p.major,
          avatar_url: p.avatar_url,
          last_seen: p.last_seen,
          last_message: last ? last.content : null,
          last_message_at: last ? last.created_at : null,
          last_sender_id: last ? last.sender_id : null,
          unread_count: unread,
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.last_message_at || b.matched_at).localeCompare(a.last_message_at || a.matched_at));
  }
  const { data, error } = await sb.rpc('get_my_matches');
  if (error) throw error;
  return (data || []).map((row) => ({
    ...row,
    id: row.partner_id,
  }));
}

export async function apiGetMessages(matchId) {
  if (isDemoMode()) {
    return loadDemoDB()
      .messages.filter((m) => m.match_id === matchId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }
  const { data, error } = await sb
    .from('messages')
    .select('*')
    .eq('match_id', matchId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function apiMarkRead(userId, matchId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const now = new Date().toISOString();
    db.messages.forEach((m) => {
      if (m.match_id === matchId && m.sender_id !== userId && !m.read_at) m.read_at = now;
    });
    saveDemoDB(db);
    return;
  }
  await sb.rpc('mark_messages_read', { p_match_id: matchId });
}

export async function apiSendMessage(userId, matchId, content, replyToId = null) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const msg = {
      id: db.nextMsgId++,
      match_id: matchId,
      sender_id: userId,
      content,
      reply_to_id: replyToId || null,
      read_at: null,
      created_at: new Date().toISOString(),
    };
    db.messages.push(msg);
    saveDemoDB(db);
    return msg;
  }
  const payload = { match_id: matchId, sender_id: userId, content };
  if (replyToId) payload.reply_to_id = replyToId;
  const { data, error } = await sb.from('messages').insert(payload).select().single();
  if (error) {
    if (replyToId) {
      const retry = await sb
        .from('messages')
        .insert({ match_id: matchId, sender_id: userId, content })
        .select()
        .single();
      if (retry.error) throw retry.error;
      return retry.data;
    }
    throw error;
  }
  return data;
}

export async function apiPushDemoAutoReply(matchId, partnerId, myName) {
  if (!isDemoMode()) return;
  const db = loadDemoDB();
  db.messages.push({
    id: db.nextMsgId++,
    match_id: matchId,
    sender_id: partnerId,
    content: `Chào ${myName || 'bạn'} nha! Rất vui được kết nối với bạn trên VibeDate 💜`,
    read_at: null,
    created_at: new Date().toISOString(),
  });
  saveDemoDB(db);
}

export async function apiUnmatch(matchId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.matches = db.matches.filter((m) => m.id !== matchId);
    db.messages = db.messages.filter((m) => m.match_id !== matchId);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.rpc('unmatch_user', { p_match_id: matchId });
  if (error) throw error;
}

export async function apiBlock(userId, targetId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    if (!db.blocks.some((b) => b.blocker_id === userId && b.blocked_id === targetId)) {
      db.blocks.push({ blocker_id: userId, blocked_id: targetId });
    }
    const [a, b] = [userId, targetId].sort();
    const removedIds = db.matches.filter((m) => m.user_a === a && m.user_b === b).map((m) => m.id);
    db.matches = db.matches.filter((m) => !removedIds.includes(m.id));
    db.messages = db.messages.filter((m) => !removedIds.includes(m.match_id));
    saveDemoDB(db);
    return;
  }
  if (!isUuid(targetId)) return;
  const { error } = await sb.rpc('block_user', { p_target: targetId });
  if (error) throw error;
}

// -------------------- Global Lobby (Sảnh chung) --------------------
export async function apiGetGlobalMessages() {
  if (isDemoMode()) return loadDemoDB().globalMessages || [];
  const { data, error } = await sb.rpc('get_global_messages', { p_limit: 80 });
  if (error) throw error;
  return data || [];
}

export async function apiSendGlobalMessage(
  userId,
  profile,
  content,
  isAnon = false,
  replyToId = null,
  schools = []
) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    if (!db.globalMessages) db.globalMessages = [];
    const orig = replyToId ? db.globalMessages.find((m) => m.id === replyToId) : null;
    const msg = {
      id: Date.now(),
      sender_id: userId,
      is_mine: true,
      is_anonymous: isAnon,
      content,
      created_at: new Date().toISOString(),
      display_name: isAnon ? 'Sinh viên ẩn danh' : profile?.display_name || 'Sinh viên',
      avatar_url: isAnon ? null : profile?.avatar_url || null,
      school_name: isAnon ? 'Ẩn danh' : getSchoolName(profile?.school_domain, schools),
      city: isAnon ? null : profile?.city,
      reply_to_id: orig ? orig.id : null,
      reply_sender_name: orig
        ? orig.is_anonymous
          ? 'Sinh viên ẩn danh'
          : orig.display_name || 'Sinh viên'
        : null,
      reply_content: orig ? orig.content : null,
    };
    db.globalMessages.push(msg);
    saveDemoDB(db);
    return msg;
  }
  const payload = { sender_id: userId, content, is_anonymous: isAnon };
  if (replyToId) payload.reply_to_id = replyToId;
  const { error } = await sb.from('global_messages').insert(payload);
  if (error) {
    const fallback = { sender_id: userId, content };
    if (replyToId) fallback.reply_to_id = replyToId;
    const retry = await sb.from('global_messages').insert(fallback);
    if (retry.error) {
      const retry2 = await sb.from('global_messages').insert({ sender_id: userId, content });
      if (retry2.error) throw retry2.error;
    }
  }
}

export async function apiDeleteGlobalMessage(id) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.globalMessages = (db.globalMessages || []).filter((m) => m.id !== id);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('global_messages').delete().eq('id', id);
  if (error) throw error;
}

export async function apiGetPublicProfile(userId, schools = []) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const p = db.profiles.find((x) => x.id === userId);
    if (!p) return null;
    return { ...p, school_name: getSchoolName(p.school_domain, schools) };
  }
  if (!isUuid(userId)) return null;
  try {
    const { data, error } = await sb.rpc('get_public_profile', { p_user_id: userId });
    if (error) return null;
    return Array.isArray(data) ? data[0] || null : data;
  } catch {
    return null;
  }
}

// -------------------- Feedback, Reports & Account --------------------
export async function apiGetMyFeedback(userId) {
  if (isDemoMode()) {
    return (loadDemoDB().feedback || [])
      .filter((f) => f.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const { data, error } = await sb
    .from('feedback')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) return [];
  return data || [];
}

export async function apiSubmitFeedback(userId, { category, content, is_anonymous }) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    if (!db.feedback) db.feedback = [];
    db.feedback.push({
      id: Date.now(),
      user_id: userId,
      category,
      content,
      is_anonymous,
      status: 'pending',
      admin_reply: null,
      created_at: new Date().toISOString(),
    });
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('feedback').insert({
    user_id: userId,
    category,
    content,
    is_anonymous,
  });
  if (error) throw error;
}

export async function apiReport(userId, { reported_user_id, reported_email, category, reason }) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.reports.push({
      id: db.nextReportId++,
      reporter: userId,
      reported_user_id: reported_user_id || null,
      reported_email: reported_email || null,
      category,
      reason,
      status: 'pending',
      admin_note: '',
      done: false,
      created_at: new Date().toISOString(),
      resolved_at: null,
    });
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('reports').insert({
    reported_user_id: isUuid(reported_user_id) ? reported_user_id : null,
    reported_email: reported_email || null,
    category,
    reason,
  });
  if (error) throw error;
}

export async function apiLogout() {
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.currentUserId = null;
    saveDemoDB(db);
    return;
  }
  await sb.auth.signOut();
}

export async function apiDeleteAccount(userId) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.profiles = db.profiles.filter((p) => p.id !== userId);
    db.swipes = db.swipes.filter((s) => s.swiper_id !== userId && s.target_id !== userId);
    db.matches = db.matches.filter((m) => m.user_a !== userId && m.user_b !== userId);
    db.posts = (db.posts || []).filter((p) => p.user_id !== userId);
    db.stories = (db.stories || []).filter((s) => s.user_id !== userId);
    db.currentUserId = null;
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.rpc('delete_my_account');
  if (error) throw error;
  await sb.auth.signOut();
}

// -------------------- Admin API --------------------
export async function apiAdminLoadAll() {
  if (isDemoMode()) {
    const db = loadDemoDB();
    return {
      schools: [...db.schools],
      users: [...db.profiles].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      reports: [...db.reports].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      feedback: [...(db.feedback || [])].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      stats: {
        total_users: db.profiles.length,
        onboarded_users: db.profiles.filter((u) => u.onboarded).length,
        pending_approval: db.profiles.filter((u) => u.onboarded && u.approved === false && !u.locked).length,
        locked_users: db.profiles.filter((u) => u.locked).length,
        total_matches: db.matches.length,
        total_messages: db.messages.length,
        pending_reports: db.reports.filter((r) => r.status === 'pending').length,
        pending_feedback: (db.feedback || []).filter((f) => f.status === 'pending').length,
        total_schools: db.schools.length,
      },
    };
  }
  const [s, u, r, fb, st] = await Promise.all([
    sb.from('schools').select('*').order('city').order('name'),
    sb.from('profiles').select('*').order('created_at', { ascending: false }).limit(300),
    sb.from('reports').select('*').order('created_at', { ascending: false }).limit(200),
    sb.from('feedback').select('*').order('created_at', { ascending: false }).limit(200),
    sb.rpc('admin_stats'),
  ]);
  if (s.error || u.error || r.error || st.error) {
    throw new Error('Không tải được dữ liệu quản trị (kiểm tra quyền admin).');
  }
  return {
    schools: s.data || [],
    users: u.data || [],
    reports: r.data || [],
    // Feedback table is optional if upgrade-feedback.sql hasn't been applied
    feedback: fb.error ? [] : fb.data || [],
    stats: st.data || {},
  };
}

export async function apiAdminAddSchool(domain, name, city) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    if (db.schools.some((s) => s.domain === domain)) throw new Error('Mã trường này đã tồn tại.');
    db.schools.push({ domain, name, city });
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('schools').insert({ domain, name, city });
  if (error) throw error;
}

export async function apiAdminDeleteSchool(domain) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.schools = db.schools.filter((s) => s.domain !== domain);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('schools').delete().eq('domain', domain);
  if (error) throw error;
}

export async function apiAdminUpdateUser(userId, updates) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const u = db.profiles.find((x) => x.id === userId);
    if (u) Object.assign(u, updates);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('profiles').update(updates).eq('id', userId);
  if (error) throw error;
}

export async function apiAdminUpdateReport(reportId, status, note) {
  const done = status !== 'pending';
  const resolved_at = done ? new Date().toISOString() : null;
  if (isDemoMode()) {
    const db = loadDemoDB();
    const r = db.reports.find((x) => x.id === reportId);
    if (r) Object.assign(r, { status, done, admin_note: note || '', resolved_at });
    saveDemoDB(db);
    return;
  }
  const { error } = await sb
    .from('reports')
    .update({ status, done, admin_note: note || null, resolved_at })
    .eq('id', reportId);
  if (error) throw error;
}

export async function apiAdminUpdateFeedback(id, updates) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    const f = (db.feedback || []).find((x) => x.id === id);
    if (f) Object.assign(f, updates);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('feedback').update(updates).eq('id', id);
  if (error) throw error;
}

export async function apiAdminDeleteFeedback(id) {
  if (isDemoMode()) {
    const db = loadDemoDB();
    db.feedback = (db.feedback || []).filter((x) => x.id !== id);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('feedback').delete().eq('id', id);
  if (error) throw error;
}
