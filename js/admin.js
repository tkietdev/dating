/* ==========================================================================
   Giao lưu kết nối — Admin Dashboard Logic
   Hỗ trợ cả Live Supabase & Demo cục bộ.
   ========================================================================== */

const adminState = {
  tab: 'schools',
  schools: [],
  users: [],
  reports: [],
  feedback: [],
  stats: {}
};

const FB_CATEGORIES_ADMIN = {
  tinh_nang: '✨ Tính năng',
  giao_dien: '🎨 Giao diện',
  loi_bug: '🐞 Báo lỗi',
  khac: '💬 Khác'
};

function showAdminMsg(msg) {
  const el = $('admin-msg');
  el.textContent = msg || '';
  el.hidden = !msg;
}

// -------------------- Tabs --------------------
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    adminState.tab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    ['schools', 'users', 'reports', 'feedback'].forEach(t => {
      $('pane-' + t).hidden = t !== adminState.tab;
    });
  };
});

// -------------------- Data API --------------------
async function adminLoadAll() {
  try {
    if (IS_DEMO_MODE) {
      const db = loadDemoDB();
      adminState.schools = [...db.schools];
      adminState.users = [...db.profiles].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      adminState.reports = [...db.reports].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      adminState.feedback = [...(db.feedback || [])].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      adminState.stats = {
        total_users: db.profiles.length,
        onboarded_users: db.profiles.filter(u => u.onboarded).length,
        pending_approval: db.profiles.filter(u => u.onboarded && !u.approved && !u.locked).length,
        locked_users: db.profiles.filter(u => u.locked).length,
        total_matches: db.matches.length,
        total_messages: db.messages.length,
        pending_reports: db.reports.filter(r => r.status === 'pending').length,
        pending_feedback: (db.feedback || []).filter(f => f.status === 'pending').length,
        total_schools: db.schools.length
      };
    } else {
      const [s, u, r, fb, st] = await Promise.all([
        sb.from('schools').select('*').order('city').order('name'),
        sb.from('profiles').select('*').order('created_at', { ascending: false }).limit(300),
        sb.from('reports').select('*').order('created_at', { ascending: false }).limit(200),
        sb.from('feedback').select('*').order('created_at', { ascending: false }).limit(200),
        sb.rpc('admin_stats')
      ]);
      if (s.error || u.error || r.error || fb.error || st.error) {
        throw new Error('Không tải được dữ liệu quản trị.');
      }
      adminState.schools = s.data || [];
      adminState.users = u.data || [];
      adminState.reports = r.data || [];
      adminState.feedback = fb.data || [];
      adminState.stats = st.data || {};
    }
    renderStats();
    renderSchools();
    renderUsers();
    renderReports();
    renderFeedback();
  } catch (err) {
    showAdminMsg(err.message || 'Lỗi tải dữ liệu.');
  }
}

async function adminAddSchool(domain, name, city) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    if (db.schools.some(s => s.domain === domain)) throw new Error('Đuôi email này đã tồn tại.');
    db.schools.push({ domain, name, city });
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('schools').insert({ domain, name, city });
  if (error) throw error;
}

async function adminDeleteSchool(domain) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    db.schools = db.schools.filter(s => s.domain !== domain);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('schools').delete().eq('domain', domain);
  if (error) throw error;
}

async function adminToggleLock(userId, locked) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const u = db.profiles.find(x => x.id === userId);
    if (u) u.locked = locked;
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('profiles').update({ locked }).eq('id', userId);
  if (error) throw error;
}

async function adminToggleApprove(userId, approved) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const u = db.profiles.find(x => x.id === userId);
    if (u) u.approved = approved;
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('profiles').update({ approved }).eq('id', userId);
  if (error) throw error;
}

async function adminUpdateReport(reportId, status, note) {
  const done = status !== 'pending';
  const resolved_at = done ? new Date().toISOString() : null;
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const r = db.reports.find(x => x.id === reportId);
    if (r) {
      r.status = status;
      r.done = done;
      r.admin_note = note || '';
      r.resolved_at = resolved_at;
    }
    saveDemoDB(db);
    return;
  }
  const { error } = await sb
    .from('reports')
    .update({ status, done, admin_note: note || null, resolved_at })
    .eq('id', reportId);
  if (error) throw error;
}

// -------------------- Renderers --------------------
function renderStats() {
  const st = adminState.stats;
  const items = [
    ['Người dùng', st.total_users ?? 0],
    ['Đã hoàn tất hồ sơ', st.onboarded_users ?? 0],
    ['Chờ duyệt', st.pending_approval ?? 0],
    ['Bị khóa', st.locked_users ?? 0],
    ['Lượt tương hợp', st.total_matches ?? 0],
    ['Tin nhắn', st.total_messages ?? 0],
    ['Báo cáo chờ', st.pending_reports ?? 0],
    ['Góp ý chờ', st.pending_feedback ?? 0],
    ['Trường hỗ trợ', st.total_schools ?? 0]
  ];
  const grid = $('stats-grid');
  grid.replaceChildren();
  items.forEach(([label, val]) => {
    const c = escapeEl('div', 'stat-card');
    c.appendChild(escapeEl('div', 'stat-value', String(val)));
    c.appendChild(escapeEl('div', 'stat-label', label));
    grid.appendChild(c);
  });
}

function renderSchools() {
  const city = $('sc-filter-city').value;
  const list = adminState.schools.filter(s => city === 'all' || s.city === city);
  const box = $('list-schools');
  box.replaceChildren();
  if (!list.length) {
    box.appendChild(escapeEl('p', 'small', 'Không có trường nào.'));
    return;
  }
  list.forEach(s => {
    const r = escapeEl('div', 'row');
    const left = escapeEl('div', '');
    left.appendChild(escapeEl('div', '', `${s.name} (${s.domain})`));
    left.appendChild(escapeEl('span', 'badge', s.city));
    r.appendChild(left);

    const actions = escapeEl('div', 'row-actions');
    const del = escapeEl('button', 'btn btn-danger btn-sm', 'Xóa');
    del.type = 'button';
    del.onclick = async () => {
      if (!confirm(`Xóa trường ${s.name}?`)) return;
      try {
        await adminDeleteSchool(s.domain);
        toast('Đã xóa trường.', 'ok');
        adminLoadAll();
      } catch (err) {
        toast(err.message || 'Không xóa được.', 'bad');
      }
    };
    actions.appendChild(del);
    r.appendChild(actions);
    box.appendChild(r);
  });
}

function renderUsers() {
  const q = $('u-search').value.trim().toLowerCase();
  const f = $('u-filter').value;
  const list = adminState.users.filter(u => {
    if (f === 'active' && u.locked) return false;
    if (f === 'locked' && !u.locked) return false;
    if (f === 'pending_approval' && !(u.onboarded && u.approved === false && !u.locked)) return false;
    if (f === 'approved' && !u.approved) return false;
    if (q) {
      const hay = `${u.email || ''} ${u.display_name || ''} ${u.major || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const box = $('list-users');
  box.replaceChildren();
  if (!list.length) {
    box.appendChild(escapeEl('p', 'small', 'Không tìm thấy người dùng phù hợp.'));
    return;
  }
  list.forEach(u => {
    const r = escapeEl('div', 'row');
    r.style.alignItems = 'flex-start';
    const left = escapeEl('div', '');
    left.style.flex = '1';
    left.appendChild(escapeEl('div', '', `${u.display_name || '(Chưa đặt tên)'} — ${u.email}`));
    if (u.bio) {
      const bio = escapeEl('div', 'small', u.bio);
      bio.style.marginTop = '3px';
      left.appendChild(bio);
    }
    const meta = escapeEl('div', '');
    meta.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:5px';
    if (u.city) meta.appendChild(escapeEl('span', 'badge', u.city));
    meta.appendChild(escapeEl('span', u.onboarded ? 'badge badge-ok' : 'badge badge-warn', u.onboarded ? 'Đã có hồ sơ' : 'Chưa xong hồ sơ'));
    if (!u.locked) {
      meta.appendChild(escapeEl('span', u.approved !== false ? 'badge badge-ok' : 'badge badge-warn', u.approved !== false ? 'Đã duyệt' : 'Chờ duyệt'));
    }
    if (u.locked) meta.appendChild(escapeEl('span', 'badge badge-bad', 'Đã khóa'));
    left.appendChild(meta);
    r.appendChild(left);

    const actions = escapeEl('div', 'row-actions');
    if (!u.locked) {
      const isApproved = u.approved !== false;
      const appBtn = escapeEl('button', isApproved ? 'btn btn-ghost btn-sm' : 'btn btn-ok btn-sm', isApproved ? 'Hủy duyệt' : 'Duyệt');
      appBtn.type = 'button';
      appBtn.onclick = async () => {
        try {
          await adminToggleApprove(u.id, !isApproved);
          toast(isApproved ? 'Đã hủy duyệt hồ sơ.' : 'Đã duyệt trước hồ sơ!', 'ok');
          adminLoadAll();
        } catch (err) {
          toast(err.message || 'Lỗi cập nhật.', 'bad');
        }
      };
      actions.appendChild(appBtn);
    }
    const btn = escapeEl('button', u.locked ? 'btn btn-ok btn-sm' : 'btn btn-danger btn-sm', u.locked ? 'Mở khóa' : 'Khóa');
    btn.type = 'button';
    btn.onclick = async () => {
      try {
        await adminToggleLock(u.id, !u.locked);
        toast(u.locked ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.', 'ok');
        adminLoadAll();
      } catch (err) {
        toast(err.message || 'Lỗi cập nhật.', 'bad');
      }
    };
    actions.appendChild(btn);
    r.appendChild(actions);
    box.appendChild(r);
  });
}

function renderReports() {
  const f = $('r-filter').value;
  const list = adminState.reports.filter(r => f === 'all' || r.status === f);
  const box = $('list-reports');
  box.replaceChildren();
  if (!list.length) {
    box.appendChild(escapeEl('p', 'small', 'Không có báo cáo nào trong mục này.'));
    return;
  }
  list.forEach(rep => {
    const r = escapeEl('div', 'row');
    r.style.alignItems = 'flex-start';
    const left = escapeEl('div', '');
    left.style.flex = '1';
    left.appendChild(escapeEl('div', '', `Đối tượng: ${rep.reported_email || rep.reported_user_id || 'Không rõ'}`));
    left.appendChild(escapeEl('div', 'muted', rep.reason));
    const meta = escapeEl('div', '');
    meta.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
    meta.appendChild(escapeEl('span', 'badge badge-warn', REPORT_CATEGORIES[rep.category] || 'Khác'));
    meta.appendChild(escapeEl('span', 'small', formatTimeShort(rep.created_at)));
    const statusLabel = { pending: 'Chờ xử lý', resolved: 'Đã xử lý', dismissed: 'Đã bỏ qua' }[rep.status] || rep.status;
    meta.appendChild(escapeEl('span', rep.status === 'resolved' ? 'badge badge-ok' : rep.status === 'dismissed' ? 'badge' : 'badge badge-bad', statusLabel));
    left.appendChild(meta);
    r.appendChild(left);

    const actions = escapeEl('div', 'row-actions');
    actions.style.flexDirection = 'column';
    actions.style.alignItems = 'stretch';
    if (rep.status === 'pending') {
      const doneBtn = escapeEl('button', 'btn btn-ok btn-sm', 'Đã xử lý');
      doneBtn.type = 'button';
      doneBtn.onclick = async () => {
        try {
          await adminUpdateReport(rep.id, 'resolved', '');
          toast('Đã đánh dấu xử lý.', 'ok');
          adminLoadAll();
        } catch (err) { toast(err.message, 'bad'); }
      };
      const disBtn = escapeEl('button', 'btn btn-ghost btn-sm', 'Bỏ qua');
      disBtn.type = 'button';
      disBtn.onclick = async () => {
        try {
          await adminUpdateReport(rep.id, 'dismissed', '');
          toast('Đã bỏ qua báo cáo.');
          adminLoadAll();
        } catch (err) { toast(err.message, 'bad'); }
      };
      actions.append(doneBtn, disBtn);
      if (rep.reported_user_id) {
        const lockBtn = escapeEl('button', 'btn btn-danger btn-sm', 'Khóa TK');
        lockBtn.type = 'button';
        lockBtn.onclick = async () => {
          if (!confirm('Khóa tài khoản bị báo cáo này?')) return;
          try {
            await adminToggleLock(rep.reported_user_id, true);
            await adminUpdateReport(rep.id, 'resolved', 'Đã khóa tài khoản vi phạm');
            toast('Đã khóa tài khoản và đóng báo cáo.', 'ok');
            adminLoadAll();
          } catch (err) { toast(err.message, 'bad'); }
        };
        actions.appendChild(lockBtn);
      }
    }
    r.appendChild(actions);
    box.appendChild(r);
  });
}

async function adminUpdateFeedback(id, updates) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    const f = (db.feedback || []).find(x => x.id === id);
    if (f) Object.assign(f, updates);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('feedback').update(updates).eq('id', id);
  if (error) throw error;
}

async function adminDeleteFeedback(id) {
  if (IS_DEMO_MODE) {
    const db = loadDemoDB();
    db.feedback = (db.feedback || []).filter(x => x.id !== id);
    saveDemoDB(db);
    return;
  }
  const { error } = await sb.from('feedback').delete().eq('id', id);
  if (error) throw error;
}

function renderFeedback() {
  const f = $('fb-filter').value;
  const list = adminState.feedback.filter(x => f === 'all' || x.status === f);
  const box = $('list-feedback');
  box.replaceChildren();
  if (!list.length) {
    box.appendChild(escapeEl('p', 'small', 'Chưa có góp ý nào trong mục này.'));
    return;
  }
  const userMap = new Map(adminState.users.map(u => [u.id, u]));
  list.forEach(item => {
    const u = userMap.get(item.user_id);
    const senderText = item.is_anonymous
      ? '🎭 Ẩn danh'
      : (u ? `${u.display_name || '(Chưa tên)'} — ${u.email}` : 'Người dùng');
    const r = escapeEl('div', 'row');
    r.style.alignItems = 'flex-start';
    const left = escapeEl('div', '');
    left.style.flex = '1';
    left.appendChild(escapeEl('div', '', item.content));
    if (item.admin_reply) {
      const rep = escapeEl('div', 'small', `Admin đã trả lời: ${item.admin_reply}`);
      rep.style.color = 'var(--pri)';
      rep.style.marginTop = '4px';
      left.appendChild(rep);
    }
    const meta = escapeEl('div', '');
    meta.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
    meta.appendChild(escapeEl('span', 'badge', FB_CATEGORIES_ADMIN[item.category] || 'Góp ý'));
    meta.appendChild(escapeEl('span', 'small', senderText));
    meta.appendChild(escapeEl('span', 'small', formatTimeShort(item.created_at)));
    const stLabel = { pending: 'Chờ xem', planned: 'Sắp làm', done: 'Đã làm', dismissed: 'Đã đóng' }[item.status] || item.status;
    meta.appendChild(escapeEl('span', item.status === 'done' ? 'badge badge-ok' : item.status === 'planned' ? 'badge' : item.status === 'dismissed' ? 'badge badge-bad' : 'badge badge-warn', stLabel));
    left.appendChild(meta);
    r.appendChild(left);

    const actions = escapeEl('div', 'row-actions');
    actions.style.cssText = 'flex-direction:column;align-items:stretch';
    const replyBtn = escapeEl('button', 'btn btn-soft btn-sm', 'Trả lời');
    replyBtn.type = 'button';
    replyBtn.onclick = async () => {
      const ans = prompt('Phản hồi gửi tới người góp ý:', item.admin_reply || '');
      if (ans === null) return;
      try {
        await adminUpdateFeedback(item.id, { admin_reply: ans.trim() || null });
        toast('Đã lưu phản hồi.', 'ok');
        adminLoadAll();
      } catch (err) { toast(err.message, 'bad'); }
    };
    const planBtn = escapeEl('button', 'btn btn-ghost btn-sm', 'Sắp làm');
    planBtn.type = 'button';
    planBtn.onclick = async () => {
      try {
        await adminUpdateFeedback(item.id, { status: 'planned' });
        toast('Đã chuyển sang Sắp làm.', 'ok');
        adminLoadAll();
      } catch (err) { toast(err.message, 'bad'); }
    };
    const doneBtn = escapeEl('button', 'btn btn-ok btn-sm', 'Đã làm');
    doneBtn.type = 'button';
    doneBtn.onclick = async () => {
      try {
        await adminUpdateFeedback(item.id, { status: 'done' });
        toast('Đã đánh dấu Đã làm!', 'ok');
        adminLoadAll();
      } catch (err) { toast(err.message, 'bad'); }
    };
    const delBtn = escapeEl('button', 'btn btn-danger btn-sm', 'Xóa');
    delBtn.type = 'button';
    delBtn.onclick = async () => {
      if (!confirm('Xóa góp ý này?')) return;
      try {
        await adminDeleteFeedback(item.id);
        toast('Đã xóa góp ý.');
        adminLoadAll();
      } catch (err) { toast(err.message, 'bad'); }
    };
    actions.append(replyBtn, planBtn, doneBtn, delBtn);
    r.appendChild(actions);
    box.appendChild(r);
  });
}

// -------------------- Events --------------------
$('form-school').onsubmit = async e => {
  e.preventDefault();
  const domain = $('sc-domain').value.trim().toLowerCase().replace(/^@/, '');
  const name = $('sc-name').value.trim();
  const city = $('sc-city').value;
  if (!/^([a-z0-9-]+\.)+(edu\.vn|udn\.vn)$/.test(domain) || name.length < 3) {
    return toast('Nhập mã trường hợp lệ (.edu.vn / .udn.vn) và tên trường.', 'bad');
  }
  try {
    await adminAddSchool(domain, name, city);
    e.target.reset();
    toast('Đã thêm trường mới.', 'ok');
    adminLoadAll();
  } catch (err) {
    toast(err.message || 'Không thêm được trường.', 'bad');
  }
};

$('sc-filter-city').onchange = renderSchools;
$('u-search').oninput = renderUsers;
$('u-filter').onchange = renderUsers;
$('r-filter').onchange = renderReports;
$('fb-filter').onchange = renderFeedback;
$('admin-refresh').onclick = adminLoadAll;

// -------------------- Bootstrap --------------------
(async function initAdmin() {
  $('demo-banner').hidden = !IS_DEMO_MODE;
  if (IS_DEMO_MODE) {
    $('admin-panel').hidden = false;
    await adminLoadAll();
    return;
  }
  const { data, error } = await sb.rpc('is_admin');
  if (error || data !== true) {
    showAdminMsg('Bạn không có quyền admin. Hãy đăng nhập bằng tài khoản admin tại index.html trước.');
    return;
  }
  $('admin-panel').hidden = false;
  await adminLoadAll();
})();
