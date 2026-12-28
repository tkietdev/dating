/* ==========================================================================
   Datting DUT — Main Application Logic
   Hỗ trợ cả 2 chế độ:
   - Live Supabase (khi đã điền SUPABASE_URL & SUPABASE_ANON_KEY trong config.js)
   - Demo cục bộ (tự động kích hoạt để test toàn bộ tính năng khi chưa có backend)
   ========================================================================== */

const state = {
  schools: [],
  schoolFilter: 'all',
  authEmail: '',
  demoOtp: null,
  resendTimer: null,
  user: null,
  profile: null,
  isAdmin: false,
  selectedInterests: [],
  avatarFile: null,
  avatarDataUrl: null,
  discoverCity: 'tat_ca',
  discoverQueue: [],
  matches: [],
  activeMatch: null,
  activeTab: 'discover',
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
  return state.schools.find(s => s.domain === domain) || null;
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

async function apiSendOtp(email) {
  if (IS_DEMO_MODE) {
    state.demoOtp = String(Math.floor(100000 + Math.random() * 900000));
    return { demoCode: state.demoOtp };
  }
  const { error } = await sb.auth.signInWithOtp({ email });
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
      const domain = email.split('@')[1];
      const school = db.schools.find(s => s.domain === domain);
      p = {
        id: 'me-' + Date.now(),
        email,
        school_domain: school ? school.domain : null,
        display_name: '',
        birth_year: 2005,
        gender: 'nu',
        seeking: 'tat_ca',
        city: school ? school.city : 'Đà Nẵng',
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

async function apiSaveProfile(payload) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const p = db.profiles.find(x => x.id === state.user.id);
    if (!p) throw new Error('Không tìm thấy hồ sơ.');
    Object.assign(p, payload, { onboarded: true, age_ok: true });
    if (state.avatarDataUrl) p.avatar_url = state.avatarDataUrl;
    saveDemoDB(db);
    return p;
  }
  let avatar_url = state.profile.avatar_url;
  if (state.avatarFile) {
    const ext = (state.avatarFile.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${state.user.id}/avatar.${ext}`;
    const { error: upErr } = await sb.storage.from('avatars').upload(path, state.avatarFile, { upsert: true });
    if (upErr) throw upErr;
    const { data: pub } = sb.storage.from('avatars').getPublicUrl(path);
    avatar_url = pub.publicUrl + '?v=' + Date.now();
  }
  const update = { ...payload, avatar_url, onboarded: true, last_seen: new Date().toISOString() };
  const { data, error } = await sb.from('profiles').update(update).eq('id', state.user.id).select().single();
  if (error) throw error;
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

async function apiSwipe(targetId, liked) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const meId = state.user.id;
    db.swipes = db.swipes.filter(s => !(s.swiper_id === meId && s.target_id === targetId));
    db.swipes.push({ swiper_id: meId, target_id: targetId, liked });
    let matched = false;
    let match_id = null;
    if (liked) {
      const theyLiked = db.swipes.some(s => s.swiper_id === targetId && s.target_id === meId && s.liked);
      if (theyLiked) {
        const [a, b] = [meId, targetId].sort();
        let m = db.matches.find(x => x.user_a === a && x.user_b === b);
        if (!m) {
          m = { id: db.nextMatchId++, user_a: a, user_b: b, created_at: new Date().toISOString() };
          db.matches.push(m);
        }
        matched = true;
        match_id = m.id;
      }
    }
    saveDemoDB(db);
    return { matched, match_id };
  }
  const { data, error } = await sb.rpc('swipe_user', { p_target: targetId, p_liked: liked });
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

async function apiSendMessage(matchId, content) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const msg = {
      id: db.nextMsgId++,
      match_id: matchId,
      sender_id: state.user.id,
      content,
      read_at: null,
      created_at: new Date().toISOString()
    };
    db.messages.push(msg);
    saveDemoDB(db);
    return msg;
  }
  const { data, error } = await sb
    .from('messages')
    .insert({ match_id: matchId, sender_id: state.user.id, content })
    .select()
    .single();
  if (error) throw error;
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
  const list = state.schools.filter(s => {
    if (state.schoolFilter !== 'all' && s.city !== state.schoolFilter) return false;
    if (q) {
      const hay = `${s.name} ${s.domain} ${s.city}`.toLowerCase();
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
    const left = escapeEl('span', 'school-item-name');
    const tag = escapeEl('span', s.city === 'Huế' ? 'city-tag city-tag-hue' : 'city-tag city-tag-dn', s.city === 'Huế' ? 'Huế' : 'ĐN');
    left.append(tag, document.createTextNode(s.name));
    row.appendChild(left);
    row.appendChild(escapeEl('span', 'domain', '@' + s.domain));
    row.title = 'Bấm để điền gợi ý đuôi email';
    row.onclick = () => {
      const input = $('auth-email');
      const localPart = (input.value.split('@')[0] || '').trim();
      input.placeholder = 'masv@' + s.domain;
      input.value = localPart ? `${localPart}@${s.domain}` : '';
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
  const school = match ? getSchoolByDomain(match[1]) : null;
  if (!school) {
    $('auth-err').textContent = 'Email không thuộc trường được hỗ trợ tại Huế hoặc Đà Nẵng.';
    return;
  }
  if (!$('auth-age').checked) {
    $('auth-err').textContent = 'Bạn cần xác nhận đủ 18 tuổi trở lên và đồng ý quy định.';
    return;
  }
  const btn = $('btn-send-otp');
  btn.disabled = true;
  btn.textContent = 'Đang gửi...';
  try {
    const res = await apiSendOtp(email);
    state.authEmail = email;
    $('otp-desc').textContent = `Mã xác thực đã được gửi tới ${email} (${school.name}).`;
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
    const res = await apiSendOtp(state.authEmail);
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

function openProfileForm(isEdit = false) {
  const p = state.profile || {};
  $('pf-title').textContent = isEdit ? 'Chỉnh sửa hồ sơ' : 'Hoàn thiện hồ sơ';
  $('pf-cancel').hidden = !isEdit;
  $('pf-name').value = p.display_name || '';
  $('pf-birth').value = p.birth_year || 2005;
  $('pf-year').value = p.year_of_study || 2;
  $('pf-gender').value = p.gender || 'nu';
  $('pf-seeking').value = p.seeking || 'tat_ca';
  $('pf-city').value = p.city || getSchoolByDomain(p.school_domain)?.city || 'Đà Nẵng';
  $('pf-major').value = p.major || '';
  $('pf-bio').value = p.bio || '';
  $('pf-bio-count').textContent = $('pf-bio').value.length;
  state.selectedInterests = Array.isArray(p.interests) ? [...p.interests] : [];
  state.avatarFile = null;
  state.avatarDataUrl = null;
  renderInterestChips();
  renderAvatar($('pf-avatar-preview'), p, 74);
  $('pf-err').textContent = '';
  showScreen('screen-profile-form');
}

$('pf-cancel').onclick = () => {
  showScreen('main-app');
  switchTab('me');
};

$('pf-bio').oninput = e => {
  $('pf-bio-count').textContent = e.target.value.length;
};

$('pf-avatar-file').onchange = e => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 3 * 1024 * 1024) {
    toast('Ảnh quá lớn, vui lòng chọn ảnh dưới 3MB.', 'bad');
    return;
  }
  state.avatarFile = file;
  const reader = new FileReader();
  reader.onload = ev => {
    state.avatarDataUrl = ev.target.result;
    renderAvatar($('pf-avatar-preview'), { avatar_url: state.avatarDataUrl }, 74);
  };
  reader.readAsDataURL(file);
};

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
  const payload = {
    display_name,
    birth_year,
    year_of_study: Number($('pf-year').value),
    gender: $('pf-gender').value,
    seeking: $('pf-seeking').value,
    city: $('pf-city').value,
    major: $('pf-major').value.trim() || null,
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
  switchTab('discover');
  await Promise.all([loadDiscover(), loadMatches()]);
  subscribeRealtime();
}

function switchTab(tab) {
  state.activeTab = tab;
  state.activeMatch = null;
  $('topbar').hidden = false;
  $('bottom-nav').hidden = false;
  ['discover', 'matches', 'me'].forEach(t => {
    $('tab-' + t).hidden = t !== tab;
  });
  $('chat-room').hidden = true;
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  if (tab === 'me') renderMeCard();
  if (tab === 'matches') renderMatches();
}

document.querySelectorAll('.nav-item').forEach(btn => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

// -------------------- Discover / Swipe --------------------
async function loadDiscover() {
  const stage = $('discover-stage');
  stage.innerHTML = '<div class="empty-state"><div class="small">Đang tìm bạn phù hợp...</div></div>';
  try {
    state.discoverQueue = await apiGetDiscover(state.discoverCity);
    state.showCardDetails = false;
    renderDiscover();
  } catch (err) {
    stage.innerHTML = '';
    const empty = escapeEl('div', 'empty-state');
    empty.appendChild(escapeEl('p', 'muted', err.message || 'Không tải được danh sách gợi ý.'));
    stage.appendChild(empty);
  }
}

document.querySelectorAll('[data-disc-city]').forEach(btn => {
  btn.onclick = () => {
    state.discoverCity = btn.dataset.discCity;
    document.querySelectorAll('[data-disc-city]').forEach(b => b.classList.toggle('active', b === btn));
    loadDiscover();
  };
});

$('btn-refresh-discover').onclick = loadDiscover;

function renderDiscover() {
  const stage = $('discover-stage');
  stage.replaceChildren();
  const cardData = state.discoverQueue[0];
  if (!cardData) {
    const empty = escapeEl('div', 'empty-state card');
    empty.appendChild(escapeEl('div', 'empty-icon', '✨'));
    empty.appendChild(escapeEl('h3', '', 'Bạn đã xem hết hồ sơ rồi'));
    empty.appendChild(escapeEl('p', 'muted', 'Thử đổi bộ lọc thành phố hoặc quay lại sau khi có sinh viên mới nhé.'));
    const btn = escapeEl('button', 'btn btn-soft btn-sm', 'Tải lại danh sách');
    btn.onclick = loadDiscover;
    empty.appendChild(btn);
    stage.appendChild(empty);
    return;
  }

  const card = escapeEl('article', 'profile-card');
  card.id = 'active-card';

  const hero = escapeEl('div', 'profile-hero');
  if (cardData.avatar_url) {
    const img = document.createElement('img');
    img.src = cardData.avatar_url;
    img.alt = cardData.display_name;
    hero.appendChild(img);
  } else {
    hero.style.background = avatarGradient(cardData.id);
    hero.appendChild(escapeEl('div', 'hero-initials', initialsOf(cardData.display_name)));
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
  if (cardData.major) {
    body.appendChild(escapeEl('div', 'badge', '🎓 ' + cardData.major));
  }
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
  stage.appendChild(card);

  const actions = escapeEl('div', 'swipe-actions');
  const passBtn = escapeEl('button', 'action-circle action-pass', '✕');
  passBtn.title = 'Bỏ qua (Phím ←)';
  passBtn.onclick = () => handleSwipe(false);

  const infoBtn = escapeEl('button', 'action-circle action-info', 'ℹ');
  infoBtn.title = 'Xem thêm thông tin';
  infoBtn.onclick = () => {
    state.showCardDetails = !state.showCardDetails;
    renderDiscover();
  };

  const likeBtn = escapeEl('button', 'action-circle action-like', '♥');
  likeBtn.title = 'Thích (Phím →)';
  likeBtn.onclick = () => handleSwipe(true);

  actions.append(passBtn, infoBtn, likeBtn);
  stage.appendChild(actions);
}

let swiping = false;
async function handleSwipe(liked) {
  if (swiping || !state.discoverQueue.length) return;
  swiping = true;
  const target = state.discoverQueue[0];
  const cardEl = $('active-card');
  if (cardEl) cardEl.classList.add(liked ? 'swipe-right' : 'swipe-left');

  try {
    const res = await apiSwipe(target.id, liked);
    setTimeout(async () => {
      state.discoverQueue.shift();
      state.showCardDetails = false;
      renderDiscover();
      if (res && res.matched) {
        await loadMatches();
        const found = state.matches.find(m => m.match_id === res.match_id);
        state.lastMatchedObj = found || { match_id: res.match_id, ...target };
        showMatchModal(target);
      }
      swiping = false;
    }, 220);
  } catch (err) {
    if (cardEl) cardEl.classList.remove('swipe-left', 'swipe-right');
    toast(err.message || 'Không thực hiện được.', 'bad');
    swiping = false;
  }
}

document.addEventListener('keydown', e => {
  if (state.activeTab !== 'discover' || $('main-app').hidden || state.activeMatch) return;
  if (!$('modal-match').hidden || !$('modal-report').hidden || !$('modal-policy').hidden) return;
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

// -------------------- Matches & Chat --------------------
async function loadMatches() {
  try {
    state.matches = await apiGetMatches();
    const unreadTotal = state.matches.reduce((sum, m) => sum + Number(m.unread_count || 0), 0);
    const badge = $('nav-unread-badge');
    badge.textContent = unreadTotal > 9 ? '9+' : String(unreadTotal);
    badge.hidden = unreadTotal === 0;
    if (state.activeTab === 'matches' && !state.activeMatch) renderMatches();
  } catch (err) {
    console.warn('loadMatches error', err);
  }
}

function renderMatches() {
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
      ? (m.last_sender_id === state.user.id ? 'Bạn: ' : '') + m.last_message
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
  $('chat-partner-sub').textContent = [match.school_name, match.city].filter(Boolean).join(' • ');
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
  msgs.forEach(msg => {
    const mine = msg.sender_id === state.user.id;
    const bubble = escapeEl('div', 'msg ' + (mine ? 'mine' : 'theirs'));
    bubble.appendChild(escapeEl('div', '', msg.content));
    bubble.appendChild(escapeEl('div', 'msg-time', formatTimeShort(msg.created_at)));
    box.appendChild(bubble);
  });
  box.scrollTop = box.scrollHeight;
}

$('chat-back').onclick = () => {
  switchTab('matches');
  loadMatches();
};

$('chat-form').onsubmit = async e => {
  e.preventDefault();
  if (!state.activeMatch) return;
  const input = $('chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  const matchId = state.activeMatch.match_id;
  try {
    await apiSendMessage(matchId, text);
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
  if (p.major) badges.appendChild(escapeEl('span', 'badge badge-ok', '🎓 ' + p.major));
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

// -------------------- Realtime (Live Supabase) --------------------
function subscribeRealtime() {
  if (IS_DEMO_MODE || !sb || state.realtimeChannel) return;
  state.realtimeChannel = sb
    .channel('hhmt-realtime')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async payload => {
      const m = payload.new;
      if (state.activeMatch && m.match_id === state.activeMatch.match_id) {
        const msgs = await apiGetMessages(m.match_id);
        renderMessages(msgs);
        if (m.sender_id !== state.user.id) await apiMarkRead(m.match_id);
      }
      loadMatches();
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches' }, () => {
      loadMatches();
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
  $('demo-banner').hidden = !IS_DEMO_MODE;
  try {
    state.schools = await apiLoadSchools();
  } catch {
    $('auth-err').textContent = 'Không kết nối được Supabase. Hãy kiểm tra config.js.';
  }
  renderSchools();
  await bootstrapSession();
})();
