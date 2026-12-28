/* ==========================================================================
   Giao lưu kết nối — Main Application Logic
   Hỗ trợ cả 2 chế độ:
   - Live Supabase (khi đã điền SUPABASE_URL & SUPABASE_ANON_KEY trong config.js)
   - Demo cục bộ (tự động kích hoạt để test toàn bộ tính năng khi chưa có backend)
   ========================================================================== */

const state = {
  schools: [],
  schoolFilter: 'all',
  authCity: null,
  authEmail: '',
  demoOtp: null,
  resendTimer: null,
  user: null,
  profile: null,
  isAdmin: false,
  selectedInterests: [],
  avatarFile: null,
  avatarDataUrl: null,
  albumItems: [],
  activePhotoIdx: 0,
  presenceTimer: null,
  discoverCity: 'tat_ca',
  discoverGender: 'all',
  discoverSchool: 'all',
  discoverView: 'list',
  discoverAll: [],
  discoverQueue: [],
  incomingLikes: [],
  matches: [],
  activeMatch: null,
  activeTab: 'discover',
  replyChat: null,
  replyGlobal: null,
  globalAnon: false,
  introTarget: null,
  reportTargetUserId: null,
  reportTargetEmail: '',
  lastMatchedObj: null,
  realtimeChannel: null,
  showCardDetails: false
};

// -------------------- UI Helpers --------------------
function showScreen(name) {
  ['screen-auth', 'screen-otp', 'screen-profile-form', 'main-app'].forEach(id => {
    $(id).hidden = id !== name;
  });
  document.body.classList.toggle('in-app', name === 'main-app');
  $('topbar').hidden = name === 'main-app' && state.activeMatch !== null;
}

function renderAvatar(el, profile, size = 44) {
  el.replaceChildren();
  el.style.width = size + 'px';
  el.style.height = size + 'px';
  if (profile && profile.avatar_url) {
    const img = document.createElement('img');
    img.src = profile.avatar_url;
    img.alt = profile.display_name || 'avatar';
    el.style.background = 'transparent';
    el.appendChild(img);
  } else {
    el.style.background = avatarGradient(profile?.id || profile?.display_name || 'sv');
    el.textContent = initialsOf(profile?.display_name || profile?.email);
  }
}

function getSchoolByDomain(domain) {
  return state.schools.find(s => s.domain === domain)
    || SUPPORTED_SCHOOLS.find(s => s.domain === domain)
    || null;
}

function getSchoolName(domain) {
  const s = getSchoolByDomain(domain);
  return s ? s.name : 'Sinh viên Miền Trung';
}

function setThemeIcon() {
  const cur = document.documentElement.dataset.theme;
  $('theme-select').value = cur || 'auto';
}

$('top-theme-btn').onclick = () => {
  const cur = document.documentElement.dataset.theme;
  const next = cur === 'dark' ? 'light' : 'dark';
  setTheme(next);
  setThemeIcon();
};
$('theme-select').onchange = e => setTheme(e.target.value);

// -------------------- Data Layer (Live vs Demo) --------------------
async function apiLoadSchools() {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    return db.schools;
  }
  const { data, error } = await sb.from('schools').select('*').order('city').order('name');
  if (error) throw error;
  return data || [];
}

async function apiGetCurrentSession() {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    if (!db.currentUserId) return null;
    const p = db.profiles.find(x => x.id === db.currentUserId);
    if (!p) return null;
    return { user: { id: p.id, email: p.email }, profile: p, isAdmin: true };
  }
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const [{ data: profile }, { data: isAdmin }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', user.id).single(),
    sb.rpc('is_admin')
  ]);
  return { user, profile, isAdmin: isAdmin === true };
}

async function apiSendOtp(email, allowCreate = true) {
  if (IS_DEMO_MODE) {
    state.demoOtp = String(Math.floor(100000 + Math.random() * 900000));
    return { demoCode: state.demoOtp };
  }
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: allowCreate }
  });
  if (error) throw error;
  return {};
}

async function apiVerifyOtp(email, code) {
  if (IS_DEMO_MODE) {
    if (code !== state.demoOtp) throw new Error('Mã chưa đúng.');
    const db = loadDemoDB();
    let p = db.profiles.find(x => x.email === email);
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
        city: state.authCity || 'Đà Nẵng',
        major: '',
        year_of_study: 2,
        bio: '',
        interests: [],
        avatar_url: null,
        age_ok: true,
        onboarded: false,
        locked: false,
        created_at: new Date().toISOString()
      };
      db.profiles.push(p);
      // Gắn lại các lượt thích mẫu cho user mới
      db.swipes.forEach(sw => {
        if (sw.target_id === 'me') sw.target_id = p.id;
      });
    }
    p.age_ok = true;
    db.currentUserId = p.id;
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' });
  if (error) throw new Error('Mã sai hoặc đã hết hạn.');
  const r = await sb.rpc('confirm_age');
  if (r.error) throw r.error;
}

function formatPresence(iso) {
  if (!iso) return { text: '', online: false };
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 5) return { text: 'Đang hoạt động', online: true };
  if (diffMin < 60) return { text: `Hoạt động ${diffMin}p trước`, online: false };
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return { text: `Hoạt động ${diffHr}g trước`, online: false };
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return { text: `Hoạt động ${diffDay} ngày trước`, online: false };
  return { text: '', online: false };
}

function getProfilePhotos(p) {
  const arr = Array.isArray(p?.photos) ? p.photos.filter(Boolean) : [];
  if (arr.length) return arr.slice(0, 4);
  if (p?.avatar_url) return [p.avatar_url];
  return [];
}

async function apiTouchLastSeen() {
  if (IS_DEMO_MODE) {
    if (!state.user) return;
    const db = loadDemoDB();
    const p = db.profiles.find(x => x.id === state.user.id);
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

function startPresenceHeartbeat() {
  clearInterval(state.presenceTimer);
  apiTouchLastSeen();
  state.presenceTimer = setInterval(() => {
    if (document.visibilityState === 'visible' && state.user) {
      apiTouchLastSeen();
    }
  }, 120000);
}

async function apiSaveProfile(payload) {
  const kept = state.albumItems.slice(0, 4);
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const p = db.profiles.find(x => x.id === state.user.id);
    if (!p) throw new Error('Không tìm thấy hồ sơ.');
    const urls = kept.map(it => it.dataUrl || it.url).filter(Boolean);
    Object.assign(p, payload, {
      photos: urls,
      avatar_url: urls[0] || p.avatar_url || null,
      onboarded: true,
      age_ok: true,
      last_seen: new Date().toISOString()
    });
    saveDemoDB(db);
    return p;
  }
  const finalUrls = [];
  for (let i = 0; i < kept.length; i++) {
    const item = kept[i];
    if (item.file) {
      const path = `${state.user.id}/photo_${Date.now()}_${i}.jpg`;
      const { error: upErr } = await sb.storage.from('avatars').upload(path, item.file, { upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = sb.storage.from('avatars').getPublicUrl(path);
      finalUrls.push(pub.publicUrl);
    } else if (item.url) {
      finalUrls.push(item.url);
    }
  }
  const avatar_url = finalUrls[0] || state.profile.avatar_url || null;
  const update = { ...payload, avatar_url, photos: finalUrls, onboarded: true, last_seen: new Date().toISOString() };
  const { data, error } = await sb.from('profiles').update(update).eq('id', state.user.id).select().single();
  if (error) {
    // Fallback nếu chưa chạy supabase/upgrade-album-presence.sql
    const fallback = { ...payload, avatar_url, onboarded: true, last_seen: new Date().toISOString() };
    const retry = await sb.from('profiles').update(fallback).eq('id', state.user.id).select().single();
    if (retry.error) throw retry.error;
    return retry.data;
  }
  return data;
}

async function apiGetDiscover(city) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const me = db.profiles.find(x => x.id === state.user.id);
    const swipedIds = new Set(db.swipes.filter(s => s.swiper_id === me.id).map(s => s.target_id));
    const blockedIds = new Set(
      db.blocks
        .filter(b => b.blocker_id === me.id || b.blocked_id === me.id)
        .flatMap(b => [b.blocker_id, b.blocked_id])
    );
    return db.profiles
      .filter(p => p.id !== me.id && p.onboarded && !p.locked)
      .filter(p => !swipedIds.has(p.id) && !blockedIds.has(p.id))
      .filter(p => city === 'tat_ca' || p.city === city)
      .filter(p => me.seeking === 'tat_ca' || p.gender === me.seeking)
      .filter(p => p.seeking === 'tat_ca' || p.seeking === me.gender)
      .map(p => ({ ...p, school_name: getSchoolName(p.school_domain) }));
  }
  const { data, error } = await sb.rpc('get_discover_profiles', {
    p_city: city === 'tat_ca' ? null : city,
    p_limit: 25
  });
  if (error) throw error;
  return data || [];
}

async function apiSwipe(targetId, liked, intro = null) {
  const cleanIntro = liked && intro ? intro.trim().slice(0, 300) : null;
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const meId = state.user.id;
    db.swipes = db.swipes.filter(s => !(s.swiper_id === meId && s.target_id === targetId));
    db.swipes.push({ swiper_id: meId, target_id: targetId, liked, intro_message: cleanIntro, created_at: new Date().toISOString() });
    let matched = false;
    let match_id = null;
    if (liked) {
      const otherSwipe = db.swipes.find(s => s.swiper_id === targetId && s.target_id === meId && s.liked);
      if (otherSwipe) {
        const [a, b] = [meId, targetId].sort();
        let m = db.matches.find(x => x.user_a === a && x.user_b === b);
        const isNew = !m;
        if (!m) {
          m = { id: db.nextMatchId++, user_a: a, user_b: b, created_at: new Date().toISOString() };
          db.matches.push(m);
        }
        if (isNew) {
          if (otherSwipe.intro_message) {
            db.messages.push({ id: db.nextMsgId++, match_id: m.id, sender_id: targetId, content: otherSwipe.intro_message, read_at: null, created_at: new Date().toISOString() });
          }
          if (cleanIntro) {
            db.messages.push({ id: db.nextMsgId++, match_id: m.id, sender_id: meId, content: cleanIntro, read_at: null, created_at: new Date().toISOString() });
          }
        }
        matched = true;
        match_id = m.id;
      }
    }
    saveDemoDB(db);
    return { matched, match_id };
  }
  const { data, error } = await sb.rpc('swipe_user', {
    p_target: targetId,
    p_liked: liked,
    p_intro: cleanIntro
  });
  if (error) throw error;
  return data;
}

async function apiGetIncomingLikes() {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const meId = state.user.id;
    const mySwiped = new Set(db.swipes.filter(s => s.swiper_id === meId).map(s => s.target_id));
    const matchedIds = new Set(
      db.matches
        .filter(m => m.user_a === meId || m.user_b === meId)
        .map(m => (m.user_a === meId ? m.user_b : m.user_a))
    );
    return db.swipes
      .filter(s => s.target_id === meId && s.liked && !mySwiped.has(s.swiper_id) && !matchedIds.has(s.swiper_id))
      .map(s => {
        const p = db.profiles.find(x => x.id === s.swiper_id);
        if (!p || p.locked) return null;
        return {
          swiper_id: p.id,
          display_name: p.display_name,
          birth_year: p.birth_year,
          gender: p.gender,
          city: p.city,
          school_name: getSchoolName(p.school_domain),
          major: p.major,
          year_of_study: p.year_of_study,
          avatar_url: p.avatar_url,
          intro_message: s.intro_message || null,
          liked_at: s.created_at || new Date().toISOString()
        };
      })
      .filter(Boolean);
  }
  const { data, error } = await sb.rpc('get_incoming_likes');
  if (error) {
    console.warn('get_incoming_likes unavailable (run supabase/upgrade-chat.sql):', error.message);
    return [];
  }
  return data || [];
}

async function apiStartDirectChat(targetId) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const meId = state.user.id;
    if (!db.swipes.some(s => s.swiper_id === meId && s.target_id === targetId)) {
      db.swipes.push({ swiper_id: meId, target_id: targetId, liked: true, created_at: new Date().toISOString() });
    }
    const [a, b] = [meId, targetId].sort();
    let m = db.matches.find(x => x.user_a === a && x.user_b === b);
    if (!m) {
      m = { id: db.nextMatchId++, user_a: a, user_b: b, created_at: new Date().toISOString() };
      db.matches.push(m);
      const otherSwipe = db.swipes.find(s => s.swiper_id === targetId && s.target_id === meId && s.liked && s.intro_message);
      if (otherSwipe) {
        db.messages.push({ id: db.nextMsgId++, match_id: m.id, sender_id: targetId, content: otherSwipe.intro_message, read_at: null, created_at: new Date().toISOString() });
      }
    }
    saveDemoDB(db);
    return { match_id: m.id };
  }
  const { data, error } = await sb.rpc('start_direct_chat', { p_target: targetId });
  if (error) throw error;
  return data;
}

async function apiGetMatches() {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const meId = state.user.id;
    return db.matches
      .filter(m => m.user_a === meId || m.user_b === meId)
      .map(m => {
        const pid = m.user_a === meId ? m.user_b : m.user_a;
        const p = db.profiles.find(x => x.id === pid);
        if (!p || p.locked) return null;
        const msgs = db.messages.filter(x => x.match_id === m.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
        const last = msgs[msgs.length - 1];
        const unread = msgs.filter(x => x.sender_id !== meId && !x.read_at).length;
        return {
          match_id: m.id,
          matched_at: m.created_at,
          partner_id: p.id,
          display_name: p.display_name,
          birth_year: p.birth_year,
          city: p.city,
          school_name: getSchoolName(p.school_domain),
          major: p.major,
          avatar_url: p.avatar_url,
          last_message: last ? last.content : null,
          last_message_at: last ? last.created_at : null,
          last_sender_id: last ? last.sender_id : null,
          unread_count: unread
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.last_message_at || b.matched_at).localeCompare(a.last_message_at || a.matched_at));
  }
  const { data, error } = await sb.rpc('get_my_matches');
  if (error) throw error;
  return data || [];
}

async function apiGetMessages(matchId) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    return db.messages
      .filter(m => m.match_id === matchId)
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

async function apiMarkRead(matchId) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const now = new Date().toISOString();
    db.messages.forEach(m => {
      if (m.match_id === matchId && m.sender_id !== state.user.id && !m.read_at) m.read_at = now;
    });
    saveDemoDB(db);
    return;
  }
  await sb.rpc('mark_messages_read', { p_match_id: matchId });
}

async function apiSendMessage(matchId, content, replyToId = null) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const msg = {
      id: db.nextMsgId++,
      match_id: matchId,
      sender_id: state.user.id,
      content,
      reply_to_id: replyToId || null,
      read_at: null,
      created_at: new Date().toISOString()
    };
    db.messages.push(msg);
    saveDemoDB(db);
    return msg;
  }
  const payload = { match_id: matchId, sender_id: state.user.id, content };
  if (replyToId) payload.reply_to_id = replyToId;
  const { data, error } = await sb
    .from('messages')
    .insert(payload)
    .select()
    .single();
  if (error) {
    if (replyToId) {
      const retry = await sb.from('messages').insert({ match_id: matchId, sender_id: state.user.id, content }).select().single();
      if (retry.error) throw retry.error;
      return retry.data;
    }
    throw error;
  }
  return data;
}

async function apiUnmatch(matchId) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    db.matches = db.matches.filter(m => m.id !== matchId);
    db.messages = db.messages.filter(m => m.match_id !== matchId);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.rpc('unmatch_user', { p_match_id: matchId });
  if (error) throw error;
}

async function apiBlock(targetId) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    if (!db.blocks.some(b => b.blocker_id === state.user.id && b.blocked_id === targetId)) {
      db.blocks.push({ blocker_id: state.user.id, blocked_id: targetId });
    }
    const [a, b] = [state.user.id, targetId].sort();
    const removedIds = db.matches.filter(m => m.user_a === a && m.user_b === b).map(m => m.id);
    db.matches = db.matches.filter(m => !removedIds.includes(m.id));
    db.messages = db.messages.filter(m => !removedIds.includes(m.match_id));
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.rpc('block_user', { p_target: targetId });
  if (error) throw error;
}

async function apiReport({ reported_user_id, reported_email, category, reason }) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    db.reports.push({
      id: db.nextReportId++,
      reporter: state.user.id,
      reported_user_id: reported_user_id || null,
      reported_email: reported_email || null,
      category,
      reason,
      status: 'pending',
      admin_note: '',
      done: false,
      created_at: new Date().toISOString(),
      resolved_at: null
    });
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('reports').insert({
    reported_user_id: reported_user_id || null,
    reported_email: reported_email || null,
    category,
    reason
  });
  if (error) throw error;
}

async function apiLogout() {
  if (state.realtimeChannel && sb) {
    sb.removeChannel(state.realtimeChannel);
    state.realtimeChannel = null;
  }
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    db.currentUserId = null;
    saveDemoDB(db);
    return;
  }
  await sb.auth.signOut();
}

async function apiDeleteAccount() {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const id = state.user.id;
    db.profiles = db.profiles.filter(p => p.id !== id);
    db.swipes = db.swipes.filter(s => s.swiper_id !== id && s.target_id !== id);
    db.matches = db.matches.filter(m => m.user_a !== id && m.user_b !== id);
    db.currentUserId = null;
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.rpc('delete_my_account');
  if (error) throw error;
  await sb.auth.signOut();
}

// -------------------- School List Rendering --------------------
function renderSchools() {
  const box = $('school-list');
  box.replaceChildren();
  const q = ($('school-search')?.value || '').trim().toLowerCase();
  const list = SUPPORTED_SCHOOLS.filter(s => {
    if (state.schoolFilter !== 'all' && s.city !== state.schoolFilter) return false;
    if (q) {
      const hay = `${s.name} ${s.city}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if ($('school-count')) {
    $('school-count').textContent = `${list.length} trường`;
  }
  if (!list.length) {
    box.appendChild(escapeEl('p', 'small', 'Không tìm thấy trường phù hợp.'));
    return;
  }
  list.forEach(s => {
    const row = escapeEl('button', 'school-item');
    row.type = 'button';
    if (state.authCity === s.city) row.classList.add('selected');
    const left = escapeEl('span', 'school-item-name');
    const tag = escapeEl('span', s.city === 'Huế' ? 'city-tag city-tag-hue' : 'city-tag city-tag-dn', s.city === 'Huế' ? 'Huế' : 'ĐN');
    left.append(tag, document.createTextNode(s.name));
    row.appendChild(left);
    row.appendChild(escapeEl('span', 'domain', '@gmail.com'));
    row.title = 'Chọn trường và điền email Gmail';
    row.onclick = () => {
      state.authCity = s.city;
      renderSchools();
      const input = $('auth-email');
      const localPart = (input.value.split('@')[0] || '').trim();
      input.placeholder = 'ten@gmail.com';
      input.value = localPart ? `${localPart}@gmail.com` : '';
      input.focus();
    };
    box.appendChild(row);
  });
}

if ($('school-search')) {
  $('school-search').oninput = renderSchools;
}

document.querySelectorAll('[data-school-city]').forEach(btn => {
  btn.onclick = () => {
    state.schoolFilter = btn.dataset.schoolCity;
    document.querySelectorAll('[data-school-city]').forEach(b => b.classList.toggle('active', b === btn));
    renderSchools();
  };
});

// -------------------- Auth & OTP --------------------
function startResendCountdown(sec = 60) {
  clearInterval(state.resendTimer);
  const btn = $('btn-resend-otp');
  let left = sec;
  btn.disabled = true;
  btn.textContent = `Gửi lại (${left}s)`;
  state.resendTimer = setInterval(() => {
    left--;
    if (left <= 0) {
      clearInterval(state.resendTimer);
      btn.disabled = false;
      btn.textContent = 'Gửi lại mã';
    } else {
      btn.textContent = `Gửi lại (${left}s)`;
    }
  }, 1000);
}

$('form-auth').onsubmit = async e => {
  e.preventDefault();
  $('auth-err').textContent = '';
  const email = $('auth-email').value.trim().toLowerCase();
  const match = email.match(/^[a-z0-9._-]+@([a-z0-9.-]+)$/);
  if (!match) {
    $('auth-err').textContent = 'Vui lòng nhập địa chỉ email hợp lệ.';
    return;
  }
  if (match[1] !== 'gmail.com') {
    $('auth-err').textContent = 'Vui lòng sử dụng địa chỉ Gmail (@gmail.com).';
    return;
  }
  if (!$('auth-age').checked) {
    $('auth-err').textContent = 'Bạn cần xác nhận đủ 18 tuổi trở lên và đồng ý quy định.';
    return;
  }
  const allowCreate = true;
  const btn = $('btn-send-otp');
  btn.disabled = true;
  btn.textContent = 'Đang gửi...';
  try {
    const res = await apiSendOtp(email, allowCreate);
    state.authEmail = email;
    state.authAllowCreate = allowCreate;
    $('otp-desc').textContent = `Mã xác thực đã được gửi tới ${email}.`;
    if (res.demoCode) {
      $('otp-demo-hint').textContent = `Mã xem thử (web thật sẽ gửi qua email): ${res.demoCode}`;
      $('otp-demo-hint').hidden = false;
    } else {
      $('otp-demo-hint').hidden = true;
    }
    $('otp-code').value = '';
    $('otp-err').textContent = '';
    showScreen('screen-otp');
    startResendCountdown(60);
  } catch (err) {
    $('auth-err').textContent = err.message || 'Không gửi được mã xác thực.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Gửi mã xác thực';
  }
};

$('btn-resend-otp').onclick = async () => {
  try {
    const res = await apiSendOtp(state.authEmail, state.authAllowCreate !== false);
    if (res.demoCode) {
      $('otp-demo-hint').textContent = `Mã xem thử mới: ${res.demoCode}`;
      $('otp-demo-hint').hidden = false;
    }
    toast('Đã gửi lại mã xác thực.', 'ok');
    startResendCountdown(60);
  } catch (err) {
    toast(err.message || 'Không gửi lại được mã.', 'bad');
  }
};

$('btn-back-auth').onclick = () => {
  clearInterval(state.resendTimer);
  showScreen('screen-auth');
};

$('form-otp').onsubmit = async e => {
  e.preventDefault();
  $('otp-err').textContent = '';
  const code = $('otp-code').value.trim();
  if (!/^\d{6,8}$/.test(code)) {
    $('otp-err').textContent = 'Vui lòng nhập đủ mã gồm 6–8 chữ số.';
    return;
  }
  const btn = $('btn-verify-otp');
  btn.disabled = true;
  btn.textContent = 'Đang kiểm tra...';
  try {
    await apiVerifyOtp(state.authEmail, code);
    clearInterval(state.resendTimer);
    await bootstrapSession();
  } catch (err) {
    $('otp-err').textContent = err.message || 'Mã xác thực không hợp lệ.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Xác nhận';
  }
};

// -------------------- Profile Form (Onboarding & Edit) --------------------
function renderInterestChips() {
  const box = $('pf-interests');
  box.replaceChildren();
  INTERESTS_LIST.forEach(item => {
    const chip = escapeEl('button', 'chip' + (state.selectedInterests.includes(item) ? ' active' : ''), item);
    chip.type = 'button';
    chip.onclick = () => {
      const idx = state.selectedInterests.indexOf(item);
      if (idx >= 0) {
        state.selectedInterests.splice(idx, 1);
      } else {
        if (state.selectedInterests.length >= 6) return toast('Chọn tối đa 6 sở thích nhé.');
        state.selectedInterests.push(item);
      }
      renderInterestChips();
    };
    box.appendChild(chip);
  });
}

function renderAlbumEditor() {
  const grid = $('pf-album-grid');
  if (!grid) return;
  grid.replaceChildren();
  const countEl = $('pf-album-count');
  if (countEl) countEl.textContent = String(state.albumItems.length);

  state.albumItems.forEach((item, idx) => {
    const slot = escapeEl('div', 'album-slot');
    const img = document.createElement('img');
    img.src = item.dataUrl || item.url;
    img.alt = `Ảnh ${idx + 1}`;
    slot.appendChild(img);
    if (idx === 0) slot.appendChild(escapeEl('span', 'album-main-tag', 'Chính'));
    const rm = escapeEl('button', 'album-remove', '×');
    rm.type = 'button';
    rm.title = 'Xóa ảnh';
    rm.onclick = () => {
      state.albumItems.splice(idx, 1);
      renderAlbumEditor();
      const first = state.albumItems[0];
      renderAvatar($('pf-avatar-preview'), first ? { avatar_url: first.dataUrl || first.url } : state.profile, 74);
    };
    slot.appendChild(rm);
    grid.appendChild(slot);
  });

  if (state.albumItems.length < 4) {
    const add = escapeEl('button', 'album-add', '+');
    add.type = 'button';
    add.title = 'Thêm ảnh';
    add.onclick = () => $('pf-album-file')?.click();
    grid.appendChild(add);
  }
}

function openProfileForm(isEdit = false) {
  const p = state.profile || {};
  $('pf-title').textContent = isEdit ? 'Chỉnh sửa hồ sơ' : 'Hoàn thiện hồ sơ';
  $('pf-cancel').hidden = !isEdit;
  $('pf-name').value = p.display_name || '';
  $('pf-birth').value = p.birth_year || 2005;
  $('pf-year').value = p.year_of_study || 2;
  $('pf-gender').value = p.gender || 'nu';
  $('pf-seeking').value = p.seeking || 'tat_ca';
  $('pf-city').value = p.city || state.authCity || getSchoolByDomain(p.school_domain)?.city || 'Đà Nẵng';
  renderProfileSchoolOptions(p.school_domain || '');
  $('pf-major').value = p.major || '';
  if ($('pf-height')) $('pf-height').value = p.height_cm || '';
  $('pf-bio').value = p.bio || '';
  $('pf-bio-count').textContent = $('pf-bio').value.length;
  state.selectedInterests = Array.isArray(p.interests) ? [...p.interests] : [];
  state.avatarFile = null;
  state.avatarDataUrl = null;
  state.albumItems = getProfilePhotos(p).map(url => ({ url }));
  renderInterestChips();
  renderAlbumEditor();
  renderAvatar($('pf-avatar-preview'), p, 74);
  $('pf-err').textContent = '';
  showScreen('screen-profile-form');
}

$('pf-city').onchange = () => renderProfileSchoolOptions();

function renderProfileSchoolOptions(selectedDomain = '') {
  const select = $('pf-school');
  if (!select) return;
  const city = $('pf-city').value;
  const schools = SUPPORTED_SCHOOLS.filter(s => s.city === city);
  const placeholder = escapeEl('option', '', 'Chọn trường');
  placeholder.value = '';
  select.replaceChildren(placeholder);
  schools.forEach(school => {
    const option = escapeEl('option', '', school.name);
    option.value = school.domain;
    select.appendChild(option);
  });
  if (schools.some(school => school.domain === selectedDomain)) {
    select.value = selectedDomain;
  } else {
    select.value = '';
  }
}

$('pf-cancel').onclick = () => {
  showScreen('main-app');
  switchTab('me');
};

$('pf-bio').oninput = e => {
  $('pf-bio-count').textContent = e.target.value.length;
};

function compressImage(file, maxDim = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(blob => {
        if (!blob) return reject(new Error('Không nén được ảnh.'));
        const compressed = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
        resolve({ file: compressed, dataUrl: canvas.toDataURL('image/jpeg', quality) });
      }, 'image/jpeg', quality);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không đọc được file ảnh.'));
    };
    img.src = objectUrl;
  });
}

$('pf-avatar-file').onchange = async e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    toast('Vui lòng chọn đúng file ảnh.', 'bad');
    return;
  }
  try {
    const { file: compressed, dataUrl } = await compressImage(file, 800, 0.82);
    state.avatarFile = compressed;
    state.avatarDataUrl = dataUrl;
    if (state.albumItems.length) {
      state.albumItems[0] = { file: compressed, dataUrl };
    } else {
      state.albumItems.push({ file: compressed, dataUrl });
    }
    renderAvatar($('pf-avatar-preview'), { avatar_url: dataUrl }, 74);
    renderAlbumEditor();
    toast(`Đã nén ảnh chính (${Math.round(compressed.size / 1024)} KB).`, 'ok');
  } catch (err) {
    toast(err.message || 'Không xử lý được ảnh.', 'bad');
  }
};

if ($('pf-album-file')) {
  $('pf-album-file').onchange = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (state.albumItems.length >= 4) return toast('Tối đa 4 ảnh/hồ sơ.', 'bad');
    if (!file.type.startsWith('image/')) return toast('Vui lòng chọn đúng file ảnh.', 'bad');
    try {
      const { file: compressed, dataUrl } = await compressImage(file, 800, 0.82);
      state.albumItems.push({ file: compressed, dataUrl });
      renderAlbumEditor();
      if (state.albumItems.length === 1) {
        renderAvatar($('pf-avatar-preview'), { avatar_url: dataUrl }, 74);
      }
      toast(`Đã thêm ảnh (${Math.round(compressed.size / 1024)} KB).`, 'ok');
    } catch (err) {
      toast(err.message || 'Không xử lý được ảnh.', 'bad');
    }
  };
}

$('form-profile').onsubmit = async e => {
  e.preventDefault();
  $('pf-err').textContent = '';
  const display_name = $('pf-name').value.trim();
  const birth_year = Number($('pf-birth').value);
  const maxYear = new Date().getFullYear() - 18;
  if (display_name.length < 2) {
    $('pf-err').textContent = 'Tên hiển thị cần ít nhất 2 ký tự.';
    return;
  }
  if (!Number.isInteger(birth_year) || birth_year < 1980 || birth_year > maxYear) {
    $('pf-err').textContent = `Năm sinh hợp lệ từ 1980 đến ${maxYear} (đủ 18 tuổi).`;
    return;
  }
  const heightRaw = $('pf-height')?.value.trim();
  const height_cm = heightRaw ? Number(heightRaw) : null;
  if (height_cm !== null && (!Number.isInteger(height_cm) || height_cm < 120 || height_cm > 230)) {
    $('pf-err').textContent = 'Chiều cao hợp lệ từ 120 đến 230 cm.';
    return;
  }
  const school_domain = $('pf-school').value;
  const selectedSchool = getSchoolByDomain(school_domain);
  if (!selectedSchool || selectedSchool.city !== $('pf-city').value) {
    $('pf-err').textContent = 'Vui lòng chọn trường phù hợp với khu vực.';
    return;
  }
  const payload = {
    display_name,
    birth_year,
    year_of_study: Number($('pf-year').value),
    gender: $('pf-gender').value,
    seeking: $('pf-seeking').value,
    city: $('pf-city').value,
    school_domain,
    major: $('pf-major').value.trim() || null,
    height_cm,
    bio: $('pf-bio').value.trim() || null,
    interests: state.selectedInterests
  };
  const btn = $('btn-save-profile');
  btn.disabled = true;
  btn.textContent = 'Đang lưu...';
  try {
    state.profile = await apiSaveProfile(payload);
    toast('Đã lưu hồ sơ!', 'ok');
    enterMainApp();
  } catch (err) {
    $('pf-err').textContent = err.message || 'Không lưu được hồ sơ.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Lưu hồ sơ';
  }
};

// -------------------- Main App & Navigation --------------------
async function enterMainApp() {
  showScreen('main-app');
  $('top-admin-link').hidden = !state.isAdmin;
  $('me-admin-btn').hidden = !state.isAdmin;
  if ($('approval-banner')) {
    $('approval-banner').hidden = state.profile?.approved !== false || state.isAdmin;
  }
  switchTab('discover');
  startPresenceHeartbeat();
  await Promise.all([loadDiscover(), loadMatches()]);
  subscribeRealtime();
}

function switchTab(tab) {
  state.activeTab = tab;
  state.activeMatch = null;
  $('topbar').hidden = false;
  $('bottom-nav').hidden = false;
  ['discover', 'global', 'matches', 'me'].forEach(t => {
    $('tab-' + t).hidden = t !== tab;
  });
  $('chat-room').hidden = true;
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  if (tab === 'me') renderMeCard();
  if (tab === 'matches') renderMatches();
  if (tab === 'global') {
    if ($('nav-global-dot')) $('nav-global-dot').hidden = true;
    loadGlobalMessages();
  }
}

document.querySelectorAll('.nav-item').forEach(btn => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

// -------------------- Discover / Swipe --------------------
function populateDiscoverSchoolFilter() {
  const sel = $('disc-school-filter');
  if (!sel) return;
  const cur = state.discoverSchool;
  const names = [...new Set(state.discoverAll.map(p => p.school_name).filter(Boolean))].sort();
  sel.replaceChildren();
  const optAll = escapeEl('option', '', 'Mọi trường');
  optAll.value = 'all';
  sel.appendChild(optAll);
  names.forEach(name => {
    const o = escapeEl('option', '', name);
    o.value = name;
    sel.appendChild(o);
  });
  sel.value = names.includes(cur) ? cur : 'all';
  state.discoverSchool = sel.value;
}

function applyDiscoverFilters() {
  state.discoverQueue = state.discoverAll.filter(p => {
    if (state.discoverGender !== 'all' && p.gender !== state.discoverGender) return false;
    if (state.discoverSchool !== 'all' && p.school_name !== state.discoverSchool) return false;
    return true;
  });
  state.showCardDetails = false;
  renderDiscover();
}

async function loadDiscover() {
  const stage = $('discover-stage');
  stage.innerHTML = '<div class="empty-state"><div class="small">Đang tìm bạn phù hợp...</div></div>';
  try {
    state.discoverAll = await apiGetDiscover(state.discoverCity);
    populateDiscoverSchoolFilter();
    applyDiscoverFilters();
  } catch (err) {
    stage.innerHTML = '';
    const empty = escapeEl('div', 'empty-state');
    empty.appendChild(escapeEl('p', 'muted', err.message || 'Không tải được danh sách gợi ý.'));
    stage.appendChild(empty);
  }
}

if ($('disc-gender-filter')) {
  $('disc-gender-filter').onchange = e => {
    state.discoverGender = e.target.value;
    applyDiscoverFilters();
  };
}
if ($('disc-school-filter')) {
  $('disc-school-filter').onchange = e => {
    state.discoverSchool = e.target.value;
    applyDiscoverFilters();
  };
}

document.querySelectorAll('[data-disc-city]').forEach(btn => {
  btn.onclick = () => {
    state.discoverCity = btn.dataset.discCity;
    document.querySelectorAll('[data-disc-city]').forEach(b => b.classList.toggle('active', b === btn));
    loadDiscover();
  };
});

$('btn-refresh-discover').onclick = loadDiscover;

if ($('disc-view-toggle')) {
  $('disc-view-toggle').onclick = () => {
    state.discoverView = state.discoverView === 'list' ? 'card' : 'list';
    $('disc-view-toggle').textContent = state.discoverView === 'list' ? '🃏' : '☰';
    $('disc-view-toggle').title = state.discoverView === 'list' ? 'Chuyển sang vuốt thẻ' : 'Chuyển sang dạng danh sách';
    renderDiscover();
  };
}

function renderDiscover() {
  const stage = $('discover-stage');
  stage.replaceChildren();
  if (!state.discoverQueue.length) {
    const empty = escapeEl('div', 'empty-state card');
    empty.appendChild(escapeEl('div', 'empty-icon', '✨'));
    empty.appendChild(escapeEl('h3', '', 'Không còn hồ sơ nào phù hợp'));
    empty.appendChild(escapeEl('p', 'muted', 'Thử đổi bộ lọc thành phố / giới tính / trường hoặc quay lại sau khi có sinh viên mới nhé.'));
    const btn = escapeEl('button', 'btn btn-soft btn-sm', 'Tải lại danh sách');
    btn.onclick = loadDiscover;
    empty.appendChild(btn);
    stage.appendChild(empty);
    return;
  }

  // CHẾ ĐỘ DANH SÁCH (LƯỚI) — xem tất cả cùng lúc, không phải bấm next từng người
  if (state.discoverView === 'list') {
    const countRow = escapeEl('div', 'small', `Hiển thị ${state.discoverQueue.length} sinh viên • Bấm vào thẻ để xem đầy đủ`);
    countRow.style.padding = '0 2px';
    stage.appendChild(countRow);

    const grid = escapeEl('div', 'discover-list-grid');
    state.discoverQueue.forEach(p => {
      const card = escapeEl('article', 'mini-profile-card');
      const hero = escapeEl('div', 'mini-profile-hero');
      const photos = getProfilePhotos(p);
      if (photos.length) {
        const img = document.createElement('img');
        img.src = photos[0];
        img.alt = p.display_name || 'Sinh viên';
        img.loading = 'lazy';
        hero.appendChild(img);
      } else {
        hero.style.background = avatarGradient(p.id);
        hero.appendChild(escapeEl('span', 'mini-initials', initialsOf(p.display_name)));
      }
      const presence = formatPresence(p.last_seen);
      if (presence.online) {
        const dot = escapeEl('span', 'mini-online-dot');
        dot.title = 'Đang hoạt động';
        hero.appendChild(dot);
      }
      if (p.city) {
        hero.appendChild(escapeEl('span', 'mini-city-tag', p.city === 'Huế' ? 'Huế' : 'ĐN'));
      }
      hero.onclick = () => openProfileView(p.id, p);
      card.appendChild(hero);

      const info = escapeEl('div', 'mini-profile-body');
      info.onclick = () => openProfileView(p.id, p);
      const nameTxt = `${p.display_name || 'Sinh viên'}${p.birth_year ? ', ' + calcAge(p.birth_year) : ''}`;
      info.appendChild(escapeEl('div', 'mini-name', nameTxt));
      info.appendChild(escapeEl('div', 'mini-sub', p.school_name || p.major || p.city || ''));
      card.appendChild(info);

      const acts = escapeEl('div', 'mini-actions');
      const likeB = escapeEl('button', 'mini-btn mini-btn-like', '♥');
      likeB.type = 'button';
      likeB.title = 'Thích';
      likeB.onclick = async e => {
        e.stopPropagation();
        try {
          const res = await apiSwipe(p.id, true);
          state.discoverQueue = state.discoverQueue.filter(x => x.id !== p.id);
          state.discoverAll = state.discoverAll.filter(x => x.id !== p.id);
          renderDiscover();
          if (res && res.matched) {
            await loadMatches();
            state.lastMatchedObj = state.matches.find(m => m.match_id === res.match_id) || { match_id: res.match_id, ...p };
            showMatchModal(p);
          } else {
            toast(`Đã thích ${p.display_name || 'bạn này'}!`, 'ok');
          }
        } catch (err) { toast(err.message || 'Lỗi.', 'bad'); }
      };
      const chatB = escapeEl('button', 'mini-btn mini-btn-chat', '💬');
      chatB.type = 'button';
      chatB.title = 'Nhắn tin ngay';
      chatB.onclick = e => {
        e.stopPropagation();
        handleDirectChat(p);
      };
      const introB = escapeEl('button', 'mini-btn mini-btn-intro', '💌');
      introB.type = 'button';
      introB.title = 'Gửi lời chào kèm Thích';
      introB.onclick = e => {
        e.stopPropagation();
        openIntroLikeModal(p);
      };
      acts.append(likeB, introB, chatB);
      card.appendChild(acts);
      grid.appendChild(card);
    });
    stage.appendChild(grid);
    return;
  }

  const cardData = state.discoverQueue[0];
  if (!cardData) return;

  const card = escapeEl('article', 'profile-card');
  card.id = 'active-card';

  const photos = getProfilePhotos(cardData);
  state.activePhotoIdx = Math.min(state.activePhotoIdx, Math.max(0, photos.length - 1));
  const hero = escapeEl('div', 'profile-hero');
  const stampLike = escapeEl('div', 'swipe-stamp stamp-like', 'THÍCH');
  const stampPass = escapeEl('div', 'swipe-stamp stamp-pass', 'BỎ QUA');
  hero.append(stampLike, stampPass);

  let heroImg = null;
  const barEls = [];
  if (photos.length) {
    heroImg = document.createElement('img');
    heroImg.src = photos[state.activePhotoIdx];
    heroImg.alt = cardData.display_name || 'Sinh viên';
    hero.appendChild(heroImg);
    if (photos.length > 1) {
      const bars = escapeEl('div', 'photo-bars');
      photos.forEach((_, idx) => {
        const b = escapeEl('div', 'photo-bar' + (idx === state.activePhotoIdx ? ' active' : ''));
        barEls.push(b);
        bars.appendChild(b);
      });
      hero.appendChild(bars);

      const updatePhoto = nextIdx => {
        state.activePhotoIdx = (nextIdx + photos.length) % photos.length;
        heroImg.src = photos[state.activePhotoIdx];
        barEls.forEach((b, i) => b.classList.toggle('active', i === state.activePhotoIdx));
      };
      const tapL = escapeEl('button', 'photo-tap photo-tap-left');
      tapL.type = 'button';
      tapL.setAttribute('aria-label', 'Ảnh trước');
      tapL.onclick = e => { e.stopPropagation(); updatePhoto(state.activePhotoIdx - 1); };
      const tapR = escapeEl('button', 'photo-tap photo-tap-right');
      tapR.type = 'button';
      tapR.setAttribute('aria-label', 'Ảnh tiếp');
      tapR.onclick = e => { e.stopPropagation(); updatePhoto(state.activePhotoIdx + 1); };
      hero.append(tapL, tapR);
    }
  } else {
    hero.style.background = avatarGradient(cardData.id);
    hero.appendChild(escapeEl('div', 'hero-initials', initialsOf(cardData.display_name)));
  }

  const presence = formatPresence(cardData.last_seen);
  if (presence.text) {
    const pBadge = escapeEl('div', 'presence-pill' + (presence.online ? ' online' : ''), presence.text);
    hero.appendChild(pBadge);
  }

  if (cardData.city) {
    hero.appendChild(escapeEl('div', 'city-pill', '📍 ' + cardData.city));
  }

  const overlay = escapeEl('div', 'profile-hero-overlay');
  const nameLine = escapeEl('div', 'profile-hero-name');
  nameLine.appendChild(escapeEl('span', '', cardData.display_name || 'Sinh viên'));
  if (cardData.birth_year) nameLine.appendChild(escapeEl('span', '', String(calcAge(cardData.birth_year))));
  overlay.appendChild(nameLine);
  const subParts = [cardData.school_name];
  if (cardData.year_of_study) subParts.push(`Năm ${cardData.year_of_study}`);
  overlay.appendChild(escapeEl('div', 'profile-hero-sub', subParts.filter(Boolean).join(' • ')));
  hero.appendChild(overlay);
  card.appendChild(hero);

  const body = escapeEl('div', 'profile-body');
  const cardBadges = escapeEl('div', '');
  cardBadges.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  if (cardData.major) {
    cardBadges.appendChild(escapeEl('span', 'badge', '🎓 ' + cardData.major));
  }
  if (cardData.height_cm) {
    cardBadges.appendChild(escapeEl('span', 'badge badge-ok', '📏 ' + cardData.height_cm + ' cm'));
  }
  if (cardBadges.childNodes.length) body.appendChild(cardBadges);
  if (cardData.bio) {
    body.appendChild(escapeEl('p', 'profile-bio', cardData.bio));
  }
  if (Array.isArray(cardData.interests) && cardData.interests.length) {
    const chips = escapeEl('div', 'chips');
    cardData.interests.forEach(it => chips.appendChild(escapeEl('span', 'chip static', it)));
    body.appendChild(chips);
  }
  if (state.showCardDetails) {
    const extra = escapeEl('div', 'small', `Giới tính: ${GENDER_LABELS[cardData.gender] || 'Khác'} • Khu vực: ${cardData.city || 'Miền Trung'}`);
    extra.style.borderTop = '1px solid var(--line)';
    extra.style.paddingTop = '8px';
    body.appendChild(extra);
  }
  card.appendChild(body);
  attachTouchSwipe(card, stampLike, stampPass);
  stage.appendChild(card);

  const actions = escapeEl('div', 'swipe-actions');
  const passBtn = escapeEl('button', 'action-circle action-pass', '✕');
  passBtn.title = 'Bỏ qua (Phím ←)';
  passBtn.onclick = () => handleSwipe(false);

  const introBtn = escapeEl('button', 'action-circle action-intro', '💌');
  introBtn.title = 'Thích kèm lời chào';
  introBtn.onclick = () => openIntroLikeModal(cardData);

  const likeBtn = escapeEl('button', 'action-circle action-like', '♥');
  likeBtn.title = 'Thích (Phím →)';
  likeBtn.onclick = () => handleSwipe(true);

  const chatBtn = escapeEl('button', 'action-circle action-chat', '💬');
  chatBtn.title = 'Nhắn tin thẳng';
  chatBtn.onclick = () => handleDirectChat(cardData);

  actions.append(passBtn, introBtn, likeBtn, chatBtn);
  stage.appendChild(actions);
}

function attachTouchSwipe(cardEl, stampLike, stampPass) {
  let startX = 0;
  let currentX = 0;
  let dragging = false;

  cardEl.addEventListener('pointerdown', e => {
    if (swiping || e.button > 0) return;
    dragging = true;
    startX = e.clientX;
    currentX = 0;
    cardEl.style.transition = 'none';
    cardEl.setPointerCapture?.(e.pointerId);
  });

  cardEl.addEventListener('pointermove', e => {
    if (!dragging) return;
    currentX = e.clientX - startX;
    const rot = currentX * 0.045;
    cardEl.style.transform = `translateX(${currentX}px) rotate(${rot}deg)`;
    const ratio = Math.min(1, Math.abs(currentX) / 95);
    stampLike.style.opacity = currentX > 0 ? String(ratio) : '0';
    stampPass.style.opacity = currentX < 0 ? String(ratio) : '0';
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    cardEl.style.transition = '';
    stampLike.style.opacity = '0';
    stampPass.style.opacity = '0';
    if (currentX > 95) {
      handleSwipe(true);
    } else if (currentX < -95) {
      handleSwipe(false);
    } else {
      cardEl.style.transform = '';
    }
  };

  cardEl.addEventListener('pointerup', endDrag);
  cardEl.addEventListener('pointercancel', endDrag);
}

let swiping = false;
async function handleSwipe(liked, intro = null) {
  if (swiping || !state.discoverQueue.length) return;
  swiping = true;
  const target = state.discoverQueue[0];
  const cardEl = $('active-card');
  if (cardEl) cardEl.classList.add(liked ? 'swipe-right' : 'swipe-left');

  try {
    const res = await apiSwipe(target.id, liked, intro);
    setTimeout(async () => {
      state.discoverQueue.shift();
      state.discoverAll = state.discoverAll.filter(p => p.id !== target.id);
      state.activePhotoIdx = 0;
      state.showCardDetails = false;
      renderDiscover();
      if (res && res.matched) {
        await loadMatches();
        const found = state.matches.find(m => m.match_id === res.match_id);
        state.lastMatchedObj = found || { match_id: res.match_id, ...target };
        showMatchModal(target);
      } else if (liked && intro) {
        toast(`Đã gửi Thích & lời chào tới ${target.display_name}!`, 'ok');
      }
      swiping = false;
    }, 220);
  } catch (err) {
    if (cardEl) cardEl.classList.remove('swipe-left', 'swipe-right');
    toast(err.message || 'Không thực hiện được.', 'bad');
    swiping = false;
  }
}

function openIntroLikeModal(target) {
  state.introTarget = target;
  $('intro-like-title').textContent = `Gửi lời chào tới ${target.display_name || 'bạn này'} 💌`;
  $('intro-like-text').value = '';
  $('intro-like-count').textContent = '0';
  $('modal-intro-like').hidden = false;
  $('intro-like-text').focus();
}

$('intro-like-close').onclick = () => { $('modal-intro-like').hidden = true; };
$('intro-like-text').oninput = e => { $('intro-like-count').textContent = e.target.value.length; };
$('form-intro-like').onsubmit = async e => {
  e.preventDefault();
  const text = $('intro-like-text').value.trim();
  if (!text) return toast('Nhập lời chào mở đầu nhé!', 'bad');
  $('modal-intro-like').hidden = true;
  await handleSwipe(true, text);
};

async function handleDirectChat(target) {
  if (swiping) return;
  swiping = true;
  try {
    const res = await apiStartDirectChat(target.id);
    state.discoverQueue = state.discoverQueue.filter(p => p.id !== target.id);
    renderDiscover();
    await loadMatches();
    const matchObj = state.matches.find(m => m.match_id === res.match_id) || {
      match_id: res.match_id,
      partner_id: target.id,
      display_name: target.display_name,
      birth_year: target.birth_year,
      city: target.city,
      school_name: target.school_name,
      major: target.major,
      avatar_url: target.avatar_url
    };
    switchTab('matches');
    openChatRoom(matchObj);
  } catch (err) {
    toast(err.message || 'Không mở được cuộc trò chuyện.', 'bad');
  } finally {
    swiping = false;
  }
}

document.addEventListener('keydown', e => {
  if (state.activeTab !== 'discover' || $('main-app').hidden || state.activeMatch) return;
  if (!$('modal-match').hidden || !$('modal-intro-like').hidden || !$('modal-report').hidden || !$('modal-policy').hidden) return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'ArrowLeft') handleSwipe(false);
  if (e.key === 'ArrowRight') handleSwipe(true);
});

function showMatchModal(partner) {
  $('match-modal-text').textContent = `Bạn và ${partner.display_name} đã thích nhau! Hãy gửi lời chào nhé.`;
  const box = $('match-modal-avatars');
  box.replaceChildren();
  const a1 = escapeEl('div', 'avatar');
  renderAvatar(a1, state.profile, 72);
  const a2 = escapeEl('div', 'avatar');
  renderAvatar(a2, partner, 72);
  box.append(a1, a2);
  $('modal-match').hidden = false;
}

$('match-keep-swiping').onclick = () => { $('modal-match').hidden = true; };
$('match-go-chat').onclick = () => {
  $('modal-match').hidden = true;
  if (state.lastMatchedObj) {
    switchTab('matches');
    openChatRoom(state.lastMatchedObj);
  }
};

// -------------------- Notifications (Sound, Toast, Title & Browser) --------------------
const BASE_TITLE = 'Giao lưu kết nối — Sinh viên Huế & Đà Nẵng';
let audioCtx = null;
let soundEnabled = true;
try { soundEnabled = localStorage.getItem('hhmt_sound') !== 'off'; } catch {}

function playNotifSound(kind = 'msg') {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const playTone = (freq, start, dur, vol = 0.08) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(vol, now + start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };
    if (kind === 'match') {
      playTone(523.25, 0, 0.14, 0.09);
      playTone(659.25, 0.1, 0.16, 0.09);
      playTone(783.99, 0.2, 0.24, 0.1);
    } else if (kind === 'global') {
      playTone(587.33, 0, 0.12, 0.05);
    } else {
      playTone(660, 0, 0.09, 0.08);
      playTone(880, 0.08, 0.16, 0.08);
    }
  } catch {}
}

function updateSoundBtn() {
  const btn = $('me-sound-btn');
  if (!btn) return;
  btn.textContent = soundEnabled ? '🔊 Âm thanh thông báo: Bật' : '🔇 Âm thanh thông báo: Tắt';
}

if ($('me-sound-btn')) {
  $('me-sound-btn').onclick = () => {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem('hhmt_sound', soundEnabled ? 'on' : 'off'); } catch {}
    updateSoundBtn();
    if (soundEnabled) {
      playNotifSound('msg');
      toast('Đã bật âm thanh thông báo.', 'ok');
    } else {
      toast('Đã tắt âm thanh thông báo.');
    }
  };
}

function updateNotifBtn() {
  const btn = $('me-notif-btn');
  if (!btn) return;
  if (!('Notification' in window)) {
    btn.textContent = '🔔 Thông báo (không hỗ trợ trên trình duyệt này)';
    btn.disabled = true;
    return;
  }
  if (Notification.permission === 'granted') {
    btn.textContent = '🔔 Đã bật thông báo tin nhắn ✓';
  } else if (Notification.permission === 'denied') {
    btn.textContent = '🔕 Trình duyệt đang chặn thông báo';
  } else {
    btn.textContent = '🔔 Bật thông báo tin nhắn';
  }
}

function notifyIncoming({ title, body, tab, kind = 'msg' }) {
  playNotifSound(kind);
  const cleanBody = formatMessagePreview(body);
  if (document.visibilityState === 'visible') {
    toast(`${title}: ${cleanBody}`, 'ok');
    return;
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const n = new Notification(title, {
        body: cleanBody,
        icon: 'icons/icon.svg',
        tag: 'datting-dut-' + (tab || 'msg')
      });
      n.onclick = () => {
        window.focus();
        if (tab) switchTab(tab);
        n.close();
      };
    } catch {}
  }
}

// -------------------- Emoji / Sticker / GIF System --------------------
const EMOJI_LIST = [
  '😀','😂','🥰','😍','😘','😊','😉','😎','🥺','😭','😅','🤔',
  '🤣','😇','🤩','😋','🤤','🤗','🤭','😴','🙄','😡','😱','🤝',
  '❤️','💕','💖','💘','🔥','✨','🎉','💯','👍','👌','🙏','👋',
  '☕','🧋','🍜','🍻','🎵','📸','💻','🎓','🌸','🌈','🐱','🐶'
];

const STICKERS = [
  { id: 'hi', emoji: '👋', label: 'Chào bạn!', anim: 'stk-wave' },
  { id: 'heart', emoji: '💖', label: 'Thả tim', anim: 'stk-beat' },
  { id: 'cafe', emoji: '☕', label: 'Đi cà phê?', anim: 'stk-bounce' },
  { id: 'shy', emoji: '🙈', label: 'Ngại quá đi', anim: 'stk-wiggle' },
  { id: 'laugh', emoji: '🤣', label: 'Cười xỉu', anim: 'stk-bounce' },
  { id: 'cry', emoji: '🥺', label: 'Thương nha', anim: 'stk-pulse' },
  { id: 'clap', emoji: '🎉', label: 'Quá đỉnh!', anim: 'stk-beat' },
  { id: 'night', emoji: '🌙', label: 'Ngủ ngon', anim: 'stk-pulse' },
  { id: 'food', emoji: '🧋', label: 'Trà sữa hem?', anim: 'stk-wiggle' }
];

const GIF_CARDS = [
  { id: 'yay', emoji: '🥳', title: 'CHỐT ĐƠN!', bg: 'linear-gradient(135deg,#ec4899,#f97316)' },
  { id: 'love', emoji: '💘', title: 'YÊU RỒI ĐÓ', bg: 'linear-gradient(135deg,#e11d5c,#fb7185)' },
  { id: 'wow', emoji: '🤩', title: 'XỊN QUÁ TRỜI', bg: 'linear-gradient(135deg,#8b5cf6,#ec4899)' },
  { id: 'wait', emoji: '👀', title: 'HÓNG BIẾN', bg: 'linear-gradient(135deg,#0ea5e9,#6366f1)' },
  { id: 'ok', emoji: '😎', title: 'OK LUÔN BẠN', bg: 'linear-gradient(135deg,#10b981,#06b6d4)' },
  { id: 'sad', emoji: '😭', title: 'BUỒN XỈU', bg: 'linear-gradient(135deg,#64748b,#334155)' }
];

function isSafeGifUrl(url) {
  return /^https:\/\/[^\s"'<>]+$/i.test(url || '');
}

function formatMessagePreview(text) {
  const s = String(text || '');
  if (s.startsWith('[STICKER:')) return '[Sticker]';
  if (s.startsWith('[GIFCARD:')) return '[GIF]';
  if (s.startsWith('[GIF:')) return '[GIF]';
  return s;
}

function renderMessageContent(container, text) {
  const s = String(text || '');
  const sm = s.match(/^\[STICKER:([a-z0-9_-]+)\]$/i);
  if (sm) {
    const stk = STICKERS.find(x => x.id === sm[1]);
    if (stk) {
      const box = escapeEl('div', 'msg-sticker ' + stk.anim);
      box.appendChild(escapeEl('div', 'stk-emoji', stk.emoji));
      box.appendChild(escapeEl('div', 'stk-label', stk.label));
      container.appendChild(box);
      return;
    }
  }
  const gm = s.match(/^\[GIFCARD:([a-z0-9_-]+)\]$/i);
  if (gm) {
    const gc = GIF_CARDS.find(x => x.id === gm[1]);
    if (gc) {
      const box = escapeEl('div', 'msg-gifcard');
      box.style.background = gc.bg;
      box.appendChild(escapeEl('span', 'gc-emoji', gc.emoji));
      box.appendChild(escapeEl('span', 'gc-title', gc.title));
      container.appendChild(box);
      return;
    }
  }
  const um = s.match(/^\[GIF:(https:\/\/[^\s"'<>]+)\]$/i);
  if (um && isSafeGifUrl(um[1])) {
    const img = document.createElement('img');
    img.src = um[1];
    img.alt = 'GIF';
    img.className = 'msg-gif-img';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    container.appendChild(img);
    return;
  }
  container.appendChild(escapeEl('div', '', s));
}

let mediaTargetMode = 'global';

function sendRichMedia(content) {
  $('modal-media-picker').hidden = true;
  if (mediaTargetMode === 'global') {
    const replyToId = state.replyGlobal?.id || null;
    setGlobalReply(null);
    apiSendGlobalMessage(content, replyToId).then(loadGlobalMessages).catch(err => toast(err.message, 'bad'));
  } else if (state.activeMatch) {
    const matchId = state.activeMatch.match_id;
    const replyToId = state.replyChat?.id || null;
    setChatReply(null);
    apiSendMessage(matchId, content, replyToId)
      .then(() => apiGetMessages(matchId))
      .then(msgs => { renderMessages(msgs); loadMatches(); })
      .catch(err => toast(err.message, 'bad'));
  }
}

function initMediaPicker() {
  const emojiBox = $('media-pane-emoji');
  const stkBox = $('media-pane-sticker');
  const gifBox = $('gif-preset-grid');
  if (!emojiBox || !stkBox || !gifBox) return;

  emojiBox.replaceChildren();
  EMOJI_LIST.forEach(em => {
    const b = escapeEl('button', 'emoji-btn', em);
    b.type = 'button';
    b.onclick = () => {
      const inp = mediaTargetMode === 'global' ? $('global-input') : $('chat-input');
      if (inp) {
        inp.value += em;
        inp.focus();
      }
      $('modal-media-picker').hidden = true;
    };
    emojiBox.appendChild(b);
  });

  stkBox.replaceChildren();
  STICKERS.forEach(stk => {
    const b = escapeEl('button', 'sticker-btn');
    b.type = 'button';
    b.appendChild(escapeEl('span', 'stk-emoji', stk.emoji));
    b.appendChild(escapeEl('span', 'stk-label', stk.label));
    b.onclick = () => sendRichMedia(`[STICKER:${stk.id}]`);
    stkBox.appendChild(b);
  });

  gifBox.replaceChildren();
  GIF_CARDS.forEach(gc => {
    const b = escapeEl('button', 'gif-card-btn');
    b.type = 'button';
    b.style.background = gc.bg;
    b.appendChild(escapeEl('span', 'gc-emoji', gc.emoji));
    b.appendChild(escapeEl('span', 'gc-title', gc.title));
    b.onclick = () => sendRichMedia(`[GIFCARD:${gc.id}]`);
    gifBox.appendChild(b);
  });

  document.querySelectorAll('.media-tab').forEach(tab => {
    tab.onclick = () => {
      const t = tab.dataset.mtab;
      document.querySelectorAll('.media-tab').forEach(x => x.classList.toggle('active', x === tab));
      $('media-pane-emoji').hidden = t !== 'emoji';
      $('media-pane-sticker').hidden = t !== 'sticker';
      $('media-pane-gif').hidden = t !== 'gif';
    };
  });

  $('media-picker-close').onclick = () => { $('modal-media-picker').hidden = true; };
  $('modal-media-picker').onclick = e => {
    if (e.target.id === 'modal-media-picker') $('modal-media-picker').hidden = true;
  };
  $('form-custom-gif').onsubmit = e => {
    e.preventDefault();
    const url = $('custom-gif-url').value.trim();
    if (!isSafeGifUrl(url)) return toast('Vui lòng dán link https:// hợp lệ.', 'bad');
    $('custom-gif-url').value = '';
    sendRichMedia(`[GIF:${url}]`);
  };
}

if ($('global-media-btn')) {
  $('global-media-btn').onclick = () => {
    mediaTargetMode = 'global';
    $('modal-media-picker').hidden = false;
  };
}
if ($('chat-media-btn')) {
  $('chat-media-btn').onclick = () => {
    mediaTargetMode = 'dm';
    $('modal-media-picker').hidden = false;
  };
}

function updateDocumentTitle(unreadCount) {
  document.title = unreadCount > 0 ? `(${unreadCount}) ${BASE_TITLE}` : BASE_TITLE;
}

if ($('me-notif-btn')) {
  $('me-notif-btn').onclick = async () => {
    if (!('Notification' in window)) return toast('Trình duyệt không hỗ trợ thông báo.', 'bad');
    try {
      const perm = await Notification.requestPermission();
      updateNotifBtn();
      if (perm === 'granted') {
        playNotifSound();
        toast('Đã bật thông báo tin nhắn!', 'ok');
      } else {
        toast('Bạn chưa cho phép thông báo trên trình duyệt.', 'bad');
      }
    } catch {
      toast('Không bật được thông báo.', 'bad');
    }
  };
}

// -------------------- Matches & Chat --------------------
async function loadMatches() {
  try {
    const [matches, incoming] = await Promise.all([apiGetMatches(), apiGetIncomingLikes()]);
    state.matches = matches;
    state.incomingLikes = incoming;
    const unreadTotal = state.matches.reduce((sum, m) => sum + Number(m.unread_count || 0), 0) + incoming.length;
    const badge = $('nav-unread-badge');
    badge.textContent = unreadTotal > 9 ? '9+' : String(unreadTotal);
    badge.hidden = unreadTotal === 0;
    updateDocumentTitle(unreadTotal);
    if (state.activeTab === 'matches' && !state.activeMatch) renderMatches();
  } catch (err) {
    console.warn('loadMatches error', err);
  }
}

function renderIncomingLikes() {
  const wrap = $('incoming-likes-wrap');
  const box = $('incoming-likes-list');
  if (!wrap || !box) return;
  box.replaceChildren();
  if (!state.incomingLikes.length) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  $('incoming-likes-count').textContent = String(state.incomingLikes.length);

  state.incomingLikes.forEach(item => {
    const card = escapeEl('div', 'incoming-card');
    const top = escapeEl('div', '');
    top.style.cssText = 'display:flex;align-items:center;gap:10px';
    const av = escapeEl('div', 'avatar');
    av.style.cursor = 'pointer';
    renderAvatar(av, item, 46);
    av.onclick = () => openProfileView(item.swiper_id, item);
    top.appendChild(av);

    const info = escapeEl('div', '');
    info.style.flex = '1';
    info.style.minWidth = '0';
    info.style.cursor = 'pointer';
    info.onclick = () => openProfileView(item.swiper_id, item);
    info.appendChild(escapeEl('div', 'chat-row-name', `${item.display_name || 'Sinh viên'}, ${calcAge(item.birth_year)}`));
    info.appendChild(escapeEl('div', 'small', [item.school_name, item.city].filter(Boolean).join(' • ')));
    top.appendChild(info);
    card.appendChild(top);

    if (item.intro_message) {
      card.appendChild(escapeEl('div', 'incoming-intro', `“${item.intro_message}”`));
    }

    const btns = escapeEl('div', 'grid-2');
    const passBtn = escapeEl('button', 'btn btn-ghost btn-sm', 'Bỏ qua');
    passBtn.type = 'button';
    passBtn.onclick = async () => {
      try {
        await apiSwipe(item.swiper_id, false);
        await loadMatches();
      } catch (err) { toast(err.message, 'bad'); }
    };
    const acceptBtn = escapeEl('button', 'btn btn-sm', item.intro_message ? 'Đồng ý & chat' : 'Thích lại ♥');
    acceptBtn.type = 'button';
    acceptBtn.onclick = async () => {
      try {
        const res = await apiSwipe(item.swiper_id, true);
        await loadMatches();
        await loadDiscover();
        if (res && res.matched) {
          const found = state.matches.find(m => m.match_id === res.match_id);
          if (found) openChatRoom(found);
        }
      } catch (err) { toast(err.message, 'bad'); }
    };
    btns.append(passBtn, acceptBtn);
    card.appendChild(btns);
    box.appendChild(card);
  });
}

function renderMatches() {
  renderIncomingLikes();
  const strip = $('match-strip');
  const list = $('chat-list');
  strip.replaceChildren();
  list.replaceChildren();

  if (!state.matches.length) {
    strip.appendChild(escapeEl('p', 'small', 'Chưa có lượt tương hợp mới.'));
    const empty = escapeEl('div', 'empty-state card');
    empty.appendChild(escapeEl('div', 'empty-icon', '💌'));
    empty.appendChild(escapeEl('h3', '', 'Chưa có cuộc trò chuyện nào'));
    empty.appendChild(escapeEl('p', 'muted', 'Hãy qua mục Khám phá để tìm bạn cùng tần số nhé!'));
    const go = escapeEl('button', 'btn btn-soft btn-sm', 'Đi khám phá');
    go.onclick = () => switchTab('discover');
    empty.appendChild(go);
    list.appendChild(empty);
    return;
  }

  state.matches.forEach(m => {
    const bubble = escapeEl('button', 'match-bubble');
    bubble.type = 'button';
    const av = escapeEl('div', 'avatar');
    renderAvatar(av, m, 56);
    bubble.appendChild(av);
    bubble.appendChild(escapeEl('span', '', m.display_name || 'Sinh viên'));
    bubble.onclick = () => openChatRoom(m);
    strip.appendChild(bubble);

    const row = escapeEl('button', 'chat-row');
    row.type = 'button';
    const rowAv = escapeEl('div', 'avatar');
    renderAvatar(rowAv, m, 48);
    row.appendChild(rowAv);

    const main = escapeEl('div', 'chat-row-main');
    const top = escapeEl('div', 'chat-row-top');
    top.appendChild(escapeEl('span', 'chat-row-name', m.display_name || 'Sinh viên'));
    top.appendChild(escapeEl('span', 'small', formatTimeShort(m.last_message_at || m.matched_at)));
    main.appendChild(top);

    const previewText = m.last_message
      ? (m.last_sender_id === state.user.id ? 'Bạn: ' : '') + formatMessagePreview(m.last_message)
      : `Đã tương hợp • ${m.school_name || ''}`;
    main.appendChild(escapeEl('div', 'chat-row-preview', previewText));
    row.appendChild(main);

    if (Number(m.unread_count) > 0) {
      row.appendChild(escapeEl('span', 'unread-dot', String(m.unread_count)));
    }
    row.onclick = () => openChatRoom(m);
    list.appendChild(row);
  });
}

async function openChatRoom(match) {
  state.activeMatch = match;
  $('topbar').hidden = true;
  $('bottom-nav').hidden = true;
  $('tab-matches').hidden = true;
  $('chat-room').hidden = false;
  renderAvatar($('chat-partner-avatar'), match, 38);
  $('chat-partner-name').textContent = match.display_name || 'Sinh viên';
  const partnerPresence = formatPresence(match.last_seen);
  $('chat-partner-sub').textContent = partnerPresence.text
    ? `${partnerPresence.online ? '● ' : ''}${partnerPresence.text} • ${match.school_name || match.city || ''}`
    : [match.school_name, match.city].filter(Boolean).join(' • ');
  $('chat-messages').innerHTML = '<p class="small" style="text-align:center;margin:auto">Đang tải tin nhắn...</p>';
  try {
    const msgs = await apiGetMessages(match.match_id);
    renderMessages(msgs);
    await apiMarkRead(match.match_id);
    await loadMatches();
  } catch (err) {
    toast('Không tải được tin nhắn.', 'bad');
  }
}

function setChatReply(msg) {
  state.replyChat = msg;
  const bar = $('chat-reply-bar');
  if (!bar) return;
  if (!msg) {
    bar.hidden = true;
    return;
  }
  const who = msg.sender_id === state.user.id ? 'chính mình' : (state.activeMatch?.display_name || 'Sinh viên');
  $('chat-reply-name').textContent = `Trả lời ${who}`;
  $('chat-reply-text').textContent = formatMessagePreview(msg.content);
  bar.hidden = false;
  $('chat-input')?.focus();
}

function setGlobalReply(msg) {
  state.replyGlobal = msg;
  const bar = $('global-reply-bar');
  if (!bar) return;
  if (!msg) {
    bar.hidden = true;
    return;
  }
  const who = msg.sender_id === state.user.id ? 'chính mình' : (msg.display_name || 'Sinh viên');
  $('global-reply-name').textContent = `Trả lời ${who}`;
  $('global-reply-text').textContent = formatMessagePreview(msg.content);
  bar.hidden = false;
  $('global-input')?.focus();
}

function scrollToMsg(prefix, id) {
  const el = document.getElementById(`${prefix}-${id}`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('msg-highlight');
  void el.offsetWidth;
  el.classList.add('msg-highlight');
  setTimeout(() => el.classList.remove('msg-highlight'), 1400);
}

if ($('chat-reply-cancel')) $('chat-reply-cancel').onclick = () => setChatReply(null);
if ($('global-reply-cancel')) $('global-reply-cancel').onclick = () => setGlobalReply(null);

function renderMessages(msgs) {
  const box = $('chat-messages');
  box.replaceChildren();
  if (!msgs.length) {
    const intro = escapeEl('div', 'empty-state');
    intro.style.margin = 'auto';
    intro.appendChild(escapeEl('div', 'empty-icon', '👋'));
    intro.appendChild(escapeEl('p', 'muted', 'Hãy gửi lời chào đầu tiên để bắt đầu câu chuyện!'));
    box.appendChild(intro);
    return;
  }
  const byId = new Map(msgs.map(m => [m.id, m]));
  msgs.forEach(msg => {
    const mine = msg.sender_id === state.user.id;
    const bubble = escapeEl('div', 'msg ' + (mine ? 'mine' : 'theirs'));
    bubble.id = `dm-${msg.id}`;
    if (msg.reply_to_id) {
      const orig = byId.get(msg.reply_to_id);
      if (orig) {
        const quote = escapeEl('button', 'msg-quote');
        quote.type = 'button';
        const qName = orig.sender_id === state.user.id ? 'Bạn' : (state.activeMatch?.display_name || 'Sinh viên');
        quote.appendChild(escapeEl('span', 'msg-quote-name', qName));
        quote.appendChild(escapeEl('span', 'msg-quote-text', formatMessagePreview(orig.content)));
        quote.onclick = () => scrollToMsg('dm', orig.id);
        bubble.appendChild(quote);
      }
    }
    renderMessageContent(bubble, msg.content);
    const foot = escapeEl('div', 'msg-time');
    foot.appendChild(document.createTextNode(formatTimeShort(msg.created_at)));
    const repBtn = escapeEl('button', 'gmsg-action', '↩');
    repBtn.type = 'button';
    repBtn.title = 'Trả lời tin nhắn này';
    repBtn.onclick = () => setChatReply(msg);
    foot.appendChild(repBtn);
    bubble.appendChild(foot);
    box.appendChild(bubble);
  });
  box.scrollTop = box.scrollHeight;
}

$('chat-back').onclick = () => {
  setChatReply(null);
  switchTab('matches');
  loadMatches();
};

$('chat-form').onsubmit = async e => {
  e.preventDefault();
  if (!state.activeMatch) return;
  const input = $('chat-input');
  const text = input.value.trim();
  if (!text) return;
  const replyToId = state.replyChat?.id || null;
  input.value = '';
  setChatReply(null);
  const matchId = state.activeMatch.match_id;
  try {
    await apiSendMessage(matchId, text, replyToId);
    const msgs = await apiGetMessages(matchId);
    renderMessages(msgs);
    loadMatches();

    // Trong chế độ xem thử, giả lập tin nhắn phản hồi để người dùng trải nghiệm
    if (IS_DEMO_MODE && msgs.length === 1) {
      setTimeout(async () => {
        if (!state.activeMatch || state.activeMatch.match_id !== matchId) return;
        const db = loadDemoDB();
        db.messages.push({
          id: db.nextMsgId++,
          match_id: matchId,
          sender_id: state.activeMatch.partner_id,
          content: `Chào ${state.profile.display_name || 'bạn'} nha! Rất vui được kết nối 😊`,
          read_at: null,
          created_at: new Date().toISOString()
        });
        saveDemoDB(db);
        renderMessages(await apiGetMessages(matchId));
        await apiMarkRead(matchId);
        loadMatches();
      }, 900);
    }
  } catch (err) {
    toast(err.message || 'Không gửi được tin nhắn.', 'bad');
  }
};

// Chat Header Profile Viewer
if ($('chat-partner-open')) {
  $('chat-partner-open').onclick = () => {
    if (!state.activeMatch) return;
    openProfileView(state.activeMatch.partner_id, {
      id: state.activeMatch.partner_id,
      display_name: state.activeMatch.display_name,
      birth_year: state.activeMatch.birth_year,
      city: state.activeMatch.city,
      school_name: state.activeMatch.school_name,
      major: state.activeMatch.major,
      avatar_url: state.activeMatch.avatar_url,
      last_seen: state.activeMatch.last_seen
    }, { hideMessageBtn: true });
  };
}

// Chat Options Menu
$('chat-menu-btn').onclick = () => {
  if (!state.activeMatch) return;
  $('cm-title').textContent = state.activeMatch.display_name || 'Tùy chọn';
  $('modal-chat-menu').hidden = false;
};
$('cm-close').onclick = () => { $('modal-chat-menu').hidden = true; };

$('cm-report').onclick = () => {
  $('modal-chat-menu').hidden = true;
  openReportModal(state.activeMatch.partner_id, state.activeMatch.display_name);
};

$('cm-unmatch').onclick = async () => {
  if (!confirm('Bạn muốn hủy tương hợp với người này? Lịch sử tin nhắn sẽ bị xóa.')) return;
  try {
    await apiUnmatch(state.activeMatch.match_id);
    $('modal-chat-menu').hidden = true;
    toast('Đã hủy tương hợp.');
    switchTab('matches');
    loadMatches();
  } catch (err) {
    toast(err.message || 'Không hủy được tương hợp.', 'bad');
  }
};

$('cm-block').onclick = async () => {
  if (!confirm('Chặn người dùng này? Hai bạn sẽ không thấy nhau nữa.')) return;
  try {
    await apiBlock(state.activeMatch.partner_id);
    $('modal-chat-menu').hidden = true;
    toast('Đã chặn người dùng.');
    switchTab('matches');
    loadMatches();
  } catch (err) {
    toast(err.message || 'Không chặn được người dùng.', 'bad');
  }
};

// -------------------- Me / Profile Tab --------------------
function renderMeCard() {
  const p = state.profile;
  const box = $('me-card');
  box.replaceChildren();
  const top = escapeEl('div', '');
  top.style.cssText = 'display:flex;align-items:center;gap:14px';
  const av = escapeEl('div', 'avatar');
  renderAvatar(av, p, 72);
  top.appendChild(av);

  const info = escapeEl('div', '');
  info.style.flex = '1';
  info.appendChild(escapeEl('h2', '', `${p.display_name || 'Sinh viên'}, ${calcAge(p.birth_year)}`));
  info.appendChild(escapeEl('div', 'muted', getSchoolName(p.school_domain)));
  const badges = escapeEl('div', '');
  badges.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
  if (p.city) badges.appendChild(escapeEl('span', 'badge', '📍 ' + p.city));
  if (p.height_cm) badges.appendChild(escapeEl('span', 'badge badge-ok', '📏 ' + p.height_cm + ' cm'));
  if (p.major) badges.appendChild(escapeEl('span', 'badge badge-ok', '🎓 ' + p.major));
  if (p.approved === false && !state.isAdmin) {
    badges.appendChild(escapeEl('span', 'badge badge-warn', '⏳ Chờ Admin duyệt'));
  } else {
    badges.appendChild(escapeEl('span', 'badge badge-ok', '✓ Đã duyệt'));
  }
  info.appendChild(badges);
  top.appendChild(info);
  box.appendChild(top);

  if (p.bio) box.appendChild(escapeEl('p', 'profile-bio', p.bio));
  if (Array.isArray(p.interests) && p.interests.length) {
    const chips = escapeEl('div', 'chips');
    p.interests.forEach(it => chips.appendChild(escapeEl('span', 'chip static', it)));
    box.appendChild(chips);
  }
  box.appendChild(escapeEl('p', 'small', `Email xác thực (riêng tư): ${p.email}`));
}

$('me-edit-btn').onclick = () => openProfileForm(true);
$('me-report-btn').onclick = () => openReportModal(null, '');
$('me-policy-btn').onclick = () => { $('modal-policy').hidden = false; };
$('me-logout-btn').onclick = async () => {
  await apiLogout();
  state.user = null;
  state.profile = null;
  state.isAdmin = false;
  showScreen('screen-auth');
};
$('me-delete-btn').onclick = async () => {
  if (!confirm('Xóa tài khoản vĩnh viễn? Toàn bộ hồ sơ, tương hợp và tin nhắn sẽ bị xóa không thể khôi phục.')) return;
  try {
    await apiDeleteAccount();
    toast('Đã xóa tài khoản.', 'ok');
    showScreen('screen-auth');
  } catch (err) {
    toast(err.message || 'Không xóa được tài khoản.', 'bad');
  }
};

// -------------------- Feedback Box (Hộp góp ý) --------------------
const FB_CATEGORIES = {
  tinh_nang: '✨ Tính năng',
  giao_dien: '🎨 Giao diện',
  loi_bug: '🐞 Báo lỗi',
  khac: '💬 Khác'
};
const FB_STATUS = {
  pending: ['Chờ xem', 'badge-warn'],
  planned: ['Sắp làm', 'badge'],
  done: ['Đã làm', 'badge-ok'],
  dismissed: ['Đã đóng', 'badge-bad']
};

async function apiGetMyFeedback() {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    return (db.feedback || []).filter(f => f.user_id === state.user.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const { data, error } = await sb
    .from('feedback')
    .select('*')
    .eq('user_id', state.user.id)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) return [];
  return data || [];
}

async function apiSubmitFeedback({ category, content, is_anonymous }) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    if (!db.feedback) db.feedback = [];
    db.feedback.push({
      id: Date.now(),
      user_id: state.user.id,
      category,
      content,
      is_anonymous,
      status: 'pending',
      admin_reply: null,
      created_at: new Date().toISOString()
    });
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('feedback').insert({
    user_id: state.user.id,
    category,
    content,
    is_anonymous
  });
  if (error) throw error;
}

async function loadMyFeedback() {
  const box = $('my-feedback-list');
  if (!box) return;
  box.replaceChildren();
  const list = await apiGetMyFeedback();
  if (!list.length) {
    box.appendChild(escapeEl('p', 'small', 'Bạn chưa gửi góp ý nào.'));
    return;
  }
  list.forEach(item => {
    const card = escapeEl('div', 'row');
    card.style.cssText = 'flex-direction:column;align-items:stretch;gap:5px;padding:9px 11px';
    const top = escapeEl('div', '');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px';
    top.appendChild(escapeEl('span', 'small', FB_CATEGORIES[item.category] || 'Góp ý'));
    const [stLabel, stCls] = FB_STATUS[item.status] || ['Chờ xem', 'badge'];
    top.appendChild(escapeEl('span', 'badge ' + stCls, stLabel));
    card.appendChild(top);
    card.appendChild(escapeEl('div', '', item.content));
    if (item.admin_reply) {
      const rep = escapeEl('div', 'incoming-intro', 'Admin: ' + item.admin_reply);
      rep.style.fontStyle = 'normal';
      rep.style.fontSize = '12.5px';
      card.appendChild(rep);
    }
    box.appendChild(card);
  });
}

if ($('me-feedback-btn')) {
  $('me-feedback-btn').onclick = () => {
    $('fb-content').value = '';
    $('fb-anon').checked = false;
    $('modal-feedback').hidden = false;
    loadMyFeedback();
  };
}
if ($('feedback-close')) $('feedback-close').onclick = () => { $('modal-feedback').hidden = true; };
if ($('modal-feedback')) {
  $('modal-feedback').onclick = e => {
    if (e.target.id === 'modal-feedback') $('modal-feedback').hidden = true;
  };
}
if ($('form-feedback')) {
  $('form-feedback').onsubmit = async e => {
    e.preventDefault();
    const content = $('fb-content').value.trim();
    if (content.length < 5) return toast('Nhập tối thiểu 5 ký tự nhé!', 'bad');
    try {
      await apiSubmitFeedback({
        category: $('fb-category').value,
        content,
        is_anonymous: $('fb-anon').checked
      });
      $('fb-content').value = '';
      toast('Cảm ơn bạn đã góp ý cho Giao lưu kết nối! 💡', 'ok');
      loadMyFeedback();
    } catch (err) {
      toast(err.message || 'Chưa gửi được góp ý (chạy supabase/upgrade-feedback.sql).', 'bad');
    }
  };
}

// -------------------- Report & Policy Modals --------------------
function openReportModal(targetUserId, label) {
  state.reportTargetUserId = targetUserId;
  state.reportTargetEmail = label || '';
  $('report-email-field').hidden = Boolean(targetUserId);
  $('rep-email').value = '';
  $('rep-reason').value = '';
  $('modal-report').hidden = false;
}
$('report-close').onclick = () => { $('modal-report').hidden = true; };

$('form-report').onsubmit = async e => {
  e.preventDefault();
  const reason = $('rep-reason').value.trim();
  if (reason.length < 3) return toast('Vui lòng mô tả ít nhất 3 ký tự.', 'bad');
  try {
    await apiReport({
      reported_user_id: state.reportTargetUserId,
      reported_email: state.reportTargetUserId ? state.reportTargetEmail : ($('rep-email').value.trim() || null),
      category: $('rep-category').value,
      reason
    });
    $('modal-report').hidden = true;
    toast('Đã gửi báo cáo. Quản trị viên sẽ xem xét.', 'ok');
  } catch (err) {
    toast(err.message || 'Không gửi được báo cáo.', 'bad');
  }
};

$('open-policy-auth').onclick = e => { e.preventDefault(); $('modal-policy').hidden = false; };
$('policy-close').onclick = () => { $('modal-policy').hidden = true; };
$('policy-ok').onclick = () => { $('modal-policy').hidden = true; };

// -------------------- Global Chat (Sảnh chung) --------------------
async function apiGetGlobalMessages() {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    if (!db.globalMessages) {
      db.globalMessages = [
        {
          id: 1,
          sender_id: 'demo-1',
          content: 'Chào cả nhà! Có ai ở Huế cuối tuần đi cà phê sông Hương không? ☕',
          created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
          display_name: 'Thảo Linh',
          school_name: 'ĐH Ngoại ngữ, ĐH Huế',
          city: 'Huế'
        },
        {
          id: 2,
          sender_id: 'demo-2',
          content: 'Xin chào từ VKU Đà Nẵng nha! Chúc mọi người kết nối vui vẻ 🎉',
          created_at: new Date(Date.now() - 3600000).toISOString(),
          display_name: 'Quốc Minh',
          school_name: 'ĐH CNTT&TT Việt - Hàn (VKU)',
          city: 'Đà Nẵng'
        }
      ];
      saveDemoDB(db);
    }
    return db.globalMessages;
  }
  const { data, error } = await sb.rpc('get_global_messages', { p_limit: 80 });
  if (error) throw error;
  return data || [];
}

async function apiSendGlobalMessage(content, replyToId = null) {
  const isAnon = Boolean(state.globalAnon);
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    if (!db.globalMessages) db.globalMessages = [];
    const orig = replyToId ? db.globalMessages.find(m => m.id === replyToId) : null;
    const msg = {
      id: Date.now(),
      sender_id: state.user.id,
      is_mine: true,
      is_anonymous: isAnon,
      content,
      created_at: new Date().toISOString(),
      display_name: isAnon ? 'Sinh viên ẩn danh' : (state.profile.display_name || 'Sinh viên'),
      avatar_url: isAnon ? null : (state.profile.avatar_url || null),
      school_name: isAnon ? 'Ẩn danh' : getSchoolName(state.profile.school_domain),
      city: isAnon ? null : state.profile.city,
      reply_to_id: orig ? orig.id : null,
      reply_sender_name: orig ? (orig.is_anonymous ? 'Sinh viên ẩn danh' : (orig.display_name || 'Sinh viên')) : null,
      reply_content: orig ? orig.content : null
    };
    db.globalMessages.push(msg);
    saveDemoDB(db);
    return msg;
  }
  const payload = { sender_id: state.user.id, content, is_anonymous: isAnon };
  if (replyToId) payload.reply_to_id = replyToId;
  const { error } = await sb.from('global_messages').insert(payload);
  if (error) {
    // Fallback nếu chưa chạy supabase/upgrade-anonymous.sql
    const fallback = { sender_id: state.user.id, content };
    if (replyToId) fallback.reply_to_id = replyToId;
    const retry = await sb.from('global_messages').insert(fallback);
    if (retry.error) {
      const retry2 = await sb.from('global_messages').insert({ sender_id: state.user.id, content });
      if (retry2.error) throw retry2.error;
    }
  }
}

async function apiDeleteGlobalMessage(id) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    db.globalMessages = (db.globalMessages || []).filter(m => m.id !== id);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('global_messages').delete().eq('id', id);
  if (error) throw error;
}

async function loadGlobalMessages() {
  const box = $('global-messages');
  try {
    const msgs = await apiGetGlobalMessages();
    renderGlobalMessages(msgs);
  } catch (err) {
    box.replaceChildren();
    const empty = escapeEl('div', 'empty-state');
    empty.style.margin = 'auto';
    empty.appendChild(escapeEl('div', 'empty-icon', '🌐'));
    empty.appendChild(escapeEl('p', 'muted', 'Sảnh chung chưa được kích hoạt. Chạy file supabase/upgrade-global-chat.sql trên Supabase nhé!'));
    box.appendChild(empty);
  }
}

async function apiGetPublicProfile(userId) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const p = db.profiles.find(x => x.id === userId);
    if (!p) return null;
    return { ...p, school_name: getSchoolName(p.school_domain) };
  }
  try {
    const { data, error } = await sb.rpc('get_public_profile', { p_user_id: userId });
    if (error) return null;
    return Array.isArray(data) ? data[0] : data;
  } catch {
    return null;
  }
}

async function openProfileView(userId, fallback = {}, opts = {}) {
  const modal = $('modal-profile-view');
  const hero = $('pv-hero');
  const body = $('pv-body');
  if (!modal || !hero || !body) return;

  hero.replaceChildren();
  body.replaceChildren();
  body.appendChild(escapeEl('p', 'small', 'Đang tải hồ sơ...'));
  modal.hidden = false;

  const full = await apiGetPublicProfile(userId);
  const p = { ...fallback, ...(full || {}), id: userId };

  hero.replaceChildren();
  const closeBtn = escapeEl('button', 'pv-close-float', '✕');
  closeBtn.type = 'button';
  closeBtn.onclick = () => { modal.hidden = true; };
  hero.appendChild(closeBtn);

  const photos = getProfilePhotos(p);
  let pIdx = 0;
  if (photos.length) {
    const img = document.createElement('img');
    img.src = photos[0];
    img.alt = p.display_name || 'Sinh viên';
    hero.appendChild(img);
    if (photos.length > 1) {
      const bars = escapeEl('div', 'photo-bars');
      const barEls = photos.map((_, i) => {
        const b = escapeEl('div', 'photo-bar' + (i === 0 ? ' active' : ''));
        bars.appendChild(b);
        return b;
      });
      hero.appendChild(bars);
      const go = next => {
        pIdx = (next + photos.length) % photos.length;
        img.src = photos[pIdx];
        barEls.forEach((b, i) => b.classList.toggle('active', i === pIdx));
      };
      const tapL = escapeEl('button', 'photo-tap photo-tap-left');
      tapL.type = 'button';
      tapL.onclick = () => go(pIdx - 1);
      const tapR = escapeEl('button', 'photo-tap photo-tap-right');
      tapR.type = 'button';
      tapR.onclick = () => go(pIdx + 1);
      hero.append(tapL, tapR);
    }
  } else {
    hero.style.background = avatarGradient(p.id);
    hero.appendChild(escapeEl('div', 'hero-initials', initialsOf(p.display_name)));
  }

  const presence = formatPresence(p.last_seen);
  if (presence.text) {
    hero.appendChild(escapeEl('div', 'presence-pill' + (presence.online ? ' online' : ''), presence.text));
  }
  if (p.city) {
    hero.appendChild(escapeEl('div', 'city-pill', '📍 ' + p.city));
  }

  const overlay = escapeEl('div', 'profile-hero-overlay');
  const nameLine = escapeEl('div', 'profile-hero-name');
  nameLine.appendChild(escapeEl('span', '', p.display_name || 'Sinh viên'));
  if (p.birth_year) nameLine.appendChild(escapeEl('span', '', String(calcAge(p.birth_year))));
  overlay.appendChild(nameLine);
  const subParts = [p.school_name];
  if (p.year_of_study) subParts.push(`Năm ${p.year_of_study}`);
  overlay.appendChild(escapeEl('div', 'profile-hero-sub', subParts.filter(Boolean).join(' • ')));
  hero.appendChild(overlay);

  body.replaceChildren();
  const badges = escapeEl('div', '');
  badges.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  if (p.major) badges.appendChild(escapeEl('span', 'badge', '🎓 ' + p.major));
  if (p.height_cm) badges.appendChild(escapeEl('span', 'badge badge-ok', '📏 ' + p.height_cm + ' cm'));
  if (p.gender) badges.appendChild(escapeEl('span', 'badge badge-ok', GENDER_LABELS[p.gender] || 'Khác'));
  if (badges.childNodes.length) body.appendChild(badges);

  if (p.bio) body.appendChild(escapeEl('p', 'profile-bio', p.bio));
  if (Array.isArray(p.interests) && p.interests.length) {
    const chips = escapeEl('div', 'chips');
    p.interests.forEach(it => chips.appendChild(escapeEl('span', 'chip static', it)));
    body.appendChild(chips);
  }
  if (!full) {
    body.appendChild(escapeEl('p', 'small', 'Đang hiển thị thông tin cơ bản (chạy supabase/upgrade-profile-view.sql để xem đầy đủ hồ sơ).'));
  }

  const btnRow = escapeEl('div', 'grid-2');
  btnRow.style.marginTop = '6px';
  if (!opts.hideMessageBtn && userId !== state.user?.id) {
    const msgBtn = escapeEl('button', 'btn btn-sm', '💬 Nhắn tin riêng');
    msgBtn.type = 'button';
    msgBtn.style.width = '100%';
    msgBtn.onclick = () => {
      modal.hidden = true;
      handleDirectChat(p);
    };
    const close2 = escapeEl('button', 'btn btn-ghost btn-sm', 'Đóng');
    close2.type = 'button';
    close2.style.width = '100%';
    close2.onclick = () => { modal.hidden = true; };
    btnRow.append(close2, msgBtn);
  } else {
    btnRow.style.gridTemplateColumns = '1fr';
    const close2 = escapeEl('button', 'btn btn-soft btn-sm', 'Đóng');
    close2.type = 'button';
    close2.style.width = '100%';
    close2.onclick = () => { modal.hidden = true; };
    btnRow.appendChild(close2);
  }
  body.appendChild(btnRow);
}

if ($('modal-profile-view')) {
  $('modal-profile-view').onclick = e => {
    if (e.target.id === 'modal-profile-view') $('modal-profile-view').hidden = true;
  };
}

function renderGlobalMessages(msgs) {
  const box = $('global-messages');
  box.replaceChildren();
  if (!msgs.length) {
    const empty = escapeEl('div', 'empty-state');
    empty.style.margin = 'auto';
    empty.appendChild(escapeEl('div', 'empty-icon', '🌐'));
    empty.appendChild(escapeEl('p', 'muted', 'Chưa có tin nhắn nào. Hãy là người đầu tiên chào cả sảnh nhé!'));
    box.appendChild(empty);
    return;
  }
  msgs.forEach(m => {
    const mine = m.is_mine === true || m.sender_id === state.user.id;
    const isAnonMasked = Boolean(m.is_anonymous && (!m.sender_id || (!mine && !state.isAdmin)));
    const row = escapeEl('div', 'gmsg-row' + (mine ? ' mine' : ''));

    if (!mine) {
      const av = escapeEl('div', 'avatar gmsg-avatar');
      if (isAnonMasked) {
        av.style.width = '34px';
        av.style.height = '34px';
        av.style.background = 'linear-gradient(135deg, #64748b, #475569)';
        av.style.fontSize = '17px';
        av.textContent = '🎭';
        av.title = 'Sinh viên ẩn danh';
        av.onclick = () => toast('Tin nhắn ẩn danh — không thể xem hồ sơ.');
      } else {
        renderAvatar(av, m, 34);
        av.title = 'Xem hồ sơ ' + (m.display_name || 'bạn này');
        av.onclick = () => openProfileView(m.sender_id, {
          id: m.sender_id,
          display_name: m.display_name,
          city: m.city,
          school_name: m.school_name,
          avatar_url: m.avatar_url
        });
      }
      row.appendChild(av);
    }

    const wrap = escapeEl('div', 'gmsg-wrap');
    if (!mine) {
      const head = escapeEl('div', 'gmsg-meta');
      if (isAnonMasked) {
        head.appendChild(escapeEl('span', 'gmsg-name', 'Sinh viên ẩn danh'));
        head.appendChild(escapeEl('span', 'city-tag anon-tag', 'Ẩn danh'));
      } else {
        const nameBtn = escapeEl('button', 'gmsg-name-btn', m.display_name || 'Sinh viên');
        nameBtn.type = 'button';
        nameBtn.onclick = () => openProfileView(m.sender_id, {
          id: m.sender_id,
          display_name: m.display_name,
          city: m.city,
          school_name: m.school_name,
          avatar_url: m.avatar_url
        });
        head.appendChild(nameBtn);
        if (m.city) {
          head.appendChild(escapeEl('span', m.city === 'Huế' ? 'city-tag city-tag-hue' : 'city-tag city-tag-dn', m.city === 'Huế' ? 'Huế' : 'ĐN'));
        }
        if (m.school_name) {
          head.appendChild(escapeEl('span', 'gmsg-school', m.school_name));
        }
        if (m.is_anonymous && state.isAdmin) {
          head.appendChild(escapeEl('span', 'city-tag anon-tag', 'Ẩn danh (Admin thấy)'));
        }
      }
      wrap.appendChild(head);
    }

    const bubble = escapeEl('div', 'msg ' + (mine ? 'mine' : 'theirs') + (m.is_anonymous ? ' msg-anon' : ''));
    bubble.id = `gm-${m.id}`;
    if (m.reply_to_id && m.reply_content) {
      const quote = escapeEl('button', 'msg-quote');
      quote.type = 'button';
      quote.appendChild(escapeEl('span', 'msg-quote-name', m.reply_sender_name || 'Sinh viên'));
      quote.appendChild(escapeEl('span', 'msg-quote-text', formatMessagePreview(m.reply_content)));
      quote.onclick = () => scrollToMsg('gm', m.reply_to_id);
      bubble.appendChild(quote);
    }
    renderMessageContent(bubble, m.content);
    const foot = escapeEl('div', 'msg-time');
    if (mine && m.is_anonymous) {
      foot.appendChild(document.createTextNode('🎭 Ẩn danh • '));
    }
    foot.appendChild(document.createTextNode(formatTimeShort(m.created_at)));
    const repBtn = escapeEl('button', 'gmsg-action', '↩');
    repBtn.type = 'button';
    repBtn.title = 'Trả lời tin nhắn này';
    repBtn.onclick = () => setGlobalReply(m);
    foot.appendChild(repBtn);
    if (mine || state.isAdmin) {
      const del = escapeEl('button', 'gmsg-del', '×');
      del.type = 'button';
      del.title = 'Xóa tin nhắn';
      del.onclick = async () => {
        if (!confirm('Xóa tin nhắn này?')) return;
        try {
          await apiDeleteGlobalMessage(m.id);
          loadGlobalMessages();
        } catch (err) { toast(err.message || 'Không xóa được.', 'bad'); }
      };
      foot.appendChild(del);
    }
    bubble.appendChild(foot);
    wrap.appendChild(bubble);
    row.appendChild(wrap);
    box.appendChild(row);
  });
  box.scrollTop = box.scrollHeight;
}

function updateAnonUI() {
  const btn = $('global-anon-btn');
  const input = $('global-input');
  if (btn) btn.classList.toggle('active', state.globalAnon);
  if (input) input.placeholder = state.globalAnon ? '🎭 Nhắn ẩn danh cho mọi người...' : 'Nhắn gì đó cho mọi người...';
}

try { state.globalAnon = localStorage.getItem('hhmt_global_anon') === '1'; } catch {}
updateAnonUI();

if ($('global-anon-btn')) {
  $('global-anon-btn').onclick = () => {
    state.globalAnon = !state.globalAnon;
    try { localStorage.setItem('hhmt_global_anon', state.globalAnon ? '1' : '0'); } catch {}
    updateAnonUI();
    toast(state.globalAnon ? 'Đã bật chat ẩn danh 🎭' : 'Đã tắt chat ẩn danh.', 'ok');
  };
}

$('global-refresh').onclick = loadGlobalMessages;

$('global-form').onsubmit = async e => {
  e.preventDefault();
  const input = $('global-input');
  const text = input.value.trim();
  if (!text) return;
  const replyToId = state.replyGlobal?.id || null;
  input.value = '';
  setGlobalReply(null);
  try {
    await apiSendGlobalMessage(text, replyToId);
    await loadGlobalMessages();
  } catch (err) {
    toast(err.message || 'Không gửi được tin nhắn.', 'bad');
  }
};

// -------------------- Realtime (Live Supabase) --------------------
function subscribeRealtime() {
  if (IS_DEMO_MODE || !sb || state.realtimeChannel) return;
  state.realtimeChannel = sb
    .channel('hhmt-realtime')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async payload => {
      const m = payload.new;
      const isMine = m.sender_id === state.user.id;
      const inThisChat = state.activeMatch && m.match_id === state.activeMatch.match_id;
      if (inThisChat) {
        const msgs = await apiGetMessages(m.match_id);
        renderMessages(msgs);
        if (!isMine) {
          await apiMarkRead(m.match_id);
          if (document.visibilityState !== 'visible') {
            notifyIncoming({
              title: state.activeMatch.display_name || 'Tin nhắn mới',
              body: m.content,
              tab: 'matches'
            });
          } else {
            playNotifSound();
          }
        }
      } else if (!isMine) {
        const matchObj = state.matches.find(x => x.match_id === m.match_id);
        notifyIncoming({
          title: matchObj?.display_name || 'Tin nhắn mới',
          body: m.content,
          tab: 'matches'
        });
      }
      loadMatches();
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches' }, () => {
      notifyIncoming({
        title: 'Tương hợp mới 🎉',
        body: 'Bạn có một cuộc trò chuyện mới!',
        tab: 'matches',
        kind: 'match'
      });
      loadMatches();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'global_messages' }, payload => {
      if (state.activeTab === 'global') {
        loadGlobalMessages();
        if (payload.eventType === 'INSERT' && payload.new?.sender_id !== state.user.id) {
          playNotifSound('global');
        }
      } else if (payload.eventType === 'INSERT' && payload.new?.sender_id !== state.user.id) {
        if ($('nav-global-dot')) $('nav-global-dot').hidden = false;
        playNotifSound('global');
      }
    })
    .subscribe();
}

// -------------------- Bootstrap --------------------
async function bootstrapSession() {
  try {
    const sess = await apiGetCurrentSession();
    if (!sess) {
      showScreen('screen-auth');
      return;
    }
    if (!sess.profile || sess.profile.locked) {
      await apiLogout();
      showScreen('screen-auth');
      $('auth-err').textContent = sess.profile ? 'Tài khoản này đã bị khóa.' : 'Không tải được hồ sơ.';
      return;
    }
    state.user = sess.user;
    state.profile = sess.profile;
    state.isAdmin = sess.isAdmin;
    if (!state.profile.onboarded) {
      openProfileForm(false);
    } else {
      await enterMainApp();
    }
  } catch (err) {
    showScreen('screen-auth');
    $('auth-err').textContent = err.message || 'Không kết nối được máy chủ.';
  }
}

(async function init() {
  setThemeIcon();
  updateNotifBtn();
  updateSoundBtn();
  initMediaPicker();
  $('demo-banner').hidden = !IS_DEMO_MODE;
  try {
    state.schools = await apiLoadSchools();
  } catch {
    $('auth-err').textContent = 'Không kết nối được Supabase. Hãy kiểm tra config.js.';
  }
  renderSchools();
  await bootstrapSession();
})();
