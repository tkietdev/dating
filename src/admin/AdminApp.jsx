/* ==========================================================================
   AdminApp — Modular React Admin Dashboard (Schools, Users, Reports, Feedback)
   Preserves 100% existing admin functionality with unified VibeDate design
   ========================================================================== */
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Flag,
  GraduationCap,
  Lightbulb,
  Lock,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { ToastProvider, useToast } from '../hooks/useToast';
import { useTheme } from '../hooks/useTheme';
import ToastStack from '../components/common/ToastStack';
import {
  apiAdminAddSchool,
  apiAdminDeleteFeedback,
  apiAdminDeleteSchool,
  apiAdminLoadAll,
  apiAdminUpdateFeedback,
  apiAdminUpdateReport,
  apiAdminUpdateUser,
  apiGetCurrentSession,
  detectRuntimeMode,
} from '../services/api';
import { FEEDBACK_CATEGORIES, REPORT_CATEGORIES } from '../utils/constants';
import { formatTimeShort } from '../utils/formatters';

function AdminDashboard() {
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();

  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [tab, setTab] = useState('schools');

  const [schools, setSchools] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [stats, setStats] = useState({});

  // Form & Filter states
  const [scDomain, setScDomain] = useState('');
  const [scName, setScName] = useState('');
  const [scCity, setScCity] = useState('Đà Nẵng');
  const [scFilterCity, setScFilterCity] = useState('all');

  const [uSearch, setUSearch] = useState('');
  const [uFilter, setUFilter] = useState('all');
  const [rFilter, setRFilter] = useState('pending');
  const [fbFilter, setFbFilter] = useState('pending');

  const loadAll = async () => {
    setErrorMsg('');
    try {
      const data = await apiAdminLoadAll();
      setSchools(data.schools);
      setUsers(data.users);
      setReports(data.reports);
      setFeedback(data.feedback);
      setStats(data.stats);
    } catch (err) {
      setErrorMsg(err.message || 'Không tải được dữ liệu quản trị.');
    }
  };

  useEffect(() => {
    (async () => {
      const demo = await detectRuntimeMode();
      setDemoMode(demo);
      if (!demo) {
        const sess = await apiGetCurrentSession();
        if (!sess) {
          setErrorMsg('Bạn chưa đăng nhập. Vui lòng đăng nhập tại trang chính trước.');
          setLoading(false);
          return;
        }
        if (!sess.isAdmin) {
          setErrorMsg('Tài khoản của bạn không có quyền Quản trị viên.');
          setLoading(false);
          return;
        }
      }
      await loadAll();
      setLoading(false);
    })();
  }, []);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const filteredSchools = useMemo(
    () => schools.filter((s) => scFilterCity === 'all' || s.city === scFilterCity),
    [schools, scFilterCity]
  );

  const filteredUsers = useMemo(() => {
    const q = uSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (uFilter === 'active' && u.locked) return false;
      if (uFilter === 'locked' && !u.locked) return false;
      if (uFilter === 'pending_approval' && !(u.onboarded && u.approved === false && !u.locked)) return false;
      if (uFilter === 'approved' && !u.approved) return false;
      if (q && !`${u.email || ''} ${u.display_name || ''} ${u.major || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, uSearch, uFilter]);

  const filteredReports = useMemo(
    () => reports.filter((r) => rFilter === 'all' || r.status === rFilter),
    [reports, rFilter]
  );

  const filteredFeedback = useMemo(
    () => feedback.filter((f) => fbFilter === 'all' || f.status === fbFilter),
    [feedback, fbFilter]
  );

  const handleAddSchool = async (e) => {
    e.preventDefault();
    const d = scDomain.trim().toLowerCase();
    const n = scName.trim();
    if (!d || !n) return;
    try {
      await apiAdminAddSchool(d, n, scCity);
      setScDomain('');
      setScName('');
      toast('Đã thêm trường mới!', 'ok');
      await loadAll();
    } catch (err) {
      toast(err.message || 'Không thêm được trường.', 'bad');
    }
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)' }}>
      {demoMode && (
        <div className="demo-ribbon">
          Chế độ quản trị Demo cục bộ (dữ liệu lưu trong localStorage)
        </div>
      )}

      <main className="admin-shell">
        <header
          className="card"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-logo">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 800 }}>Quản trị VibeDate</h1>
              <p className="text-xs text-muted">Quản lý trường học, người dùng, báo cáo vi phạm &amp; góp ý</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" className="icon-circle" onClick={toggleTheme} title="Đổi Sáng/Tối">
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button type="button" className="btn btn-soft btn-sm" onClick={loadAll}>
              <RefreshCw size={15} />
              <span>Làm mới</span>
            </button>
            <a href="/" className="btn btn-ghost btn-sm">
              <ArrowLeft size={15} />
              <span>Về ứng dụng</span>
            </a>
          </div>
        </header>

        {errorMsg && (
          <div className="card" style={{ color: 'var(--danger)', fontWeight: 700 }}>
            {errorMsg}
          </div>
        )}

        {!loading && !errorMsg && (
          <>
            {/* Stats Overview */}
            <div className="stats-grid">
              {[
                ['Người dùng', stats.total_users ?? 0],
                ['Đã có hồ sơ', stats.onboarded_users ?? 0],
                ['Chờ duyệt', stats.pending_approval ?? 0],
                ['Bị khóa', stats.locked_users ?? 0],
                ['Tương hợp', stats.total_matches ?? 0],
                ['Tin nhắn', stats.total_messages ?? 0],
                ['Báo cáo chờ', stats.pending_reports ?? 0],
                ['Góp ý chờ', stats.pending_feedback ?? 0],
                ['Trường hỗ trợ', stats.total_schools ?? 0],
              ].map(([label, val]) => (
                <div key={label} className="stat-card">
                  <div className="stat-val">{val}</div>
                  <div className="text-xs text-muted font-bold">{label}</div>
                </div>
              ))}
            </div>

            {/* Navigation Tabs */}
            <div className="chips">
              {[
                ['schools', 'Trường học', GraduationCap],
                ['users', 'Người dùng', Users],
                ['reports', 'Báo cáo vi phạm', Flag],
                ['feedback', 'Góp ý', Lightbulb],
              ].map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  className={`chip ${tab === id ? 'active' : ''}`}
                  onClick={() => setTab(id)}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Tab: Schools */}
            {tab === 'schools' && (
              <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ fontSize: 16, fontWeight: 800 }}>Thêm trường mới</h3>
                <form onSubmit={handleAddSchool} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <input
                    className="input"
                    style={{ flex: '1 1 180px' }}
                    required
                    value={scDomain}
                    onChange={(e) => setScDomain(e.target.value)}
                    placeholder="Mã trường, vd: sv.truong.edu.vn"
                  />
                  <input
                    className="input"
                    style={{ flex: '2 1 220px' }}
                    required
                    value={scName}
                    onChange={(e) => setScName(e.target.value)}
                    placeholder="Tên trường đầy đủ"
                  />
                  <select
                    className="select"
                    style={{ width: 140 }}
                    value={scCity}
                    onChange={(e) => setScCity(e.target.value)}
                  >
                    <option value="Đà Nẵng">Đà Nẵng</option>
                    <option value="Huế">Huế</option>
                  </select>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Thêm trường
                  </button>
                </form>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="text-sm font-bold text-secondary">
                    Danh sách ({filteredSchools.length} trường)
                  </span>
                  <select
                    className="select"
                    style={{ width: 170 }}
                    value={scFilterCity}
                    onChange={(e) => setScFilterCity(e.target.value)}
                  >
                    <option value="all">Tất cả thành phố</option>
                    <option value="Huế">Huế</option>
                    <option value="Đà Nẵng">Đà Nẵng</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {filteredSchools.map((s) => (
                    <div
                      key={s.domain}
                      className="card card-compact"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: 'var(--bg)' }}
                    >
                      <div>
                        <div className="font-bold text-sm">
                          {s.name} <span className="text-muted">({s.domain})</span>
                        </div>
                        <span className="badge badge-primary" style={{ marginTop: 4 }}>
                          {s.city}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          if (!confirm(`Xóa trường ${s.name}?`)) return;
                          await apiAdminDeleteSchool(s.domain);
                          toast('Đã xóa trường.', 'ok');
                          await loadAll();
                        }}
                      >
                        <Trash2 size={14} />
                        <span>Xóa</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Tab: Users */}
            {tab === 'users' && (
              <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <input
                    className="input"
                    style={{ flex: '1 1 220px' }}
                    value={uSearch}
                    onChange={(e) => setUSearch(e.target.value)}
                    placeholder="Tìm theo tên, email hoặc ngành học..."
                  />
                  <select
                    className="select"
                    style={{ width: 200 }}
                    value={uFilter}
                    onChange={(e) => setUFilter(e.target.value)}
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="pending_approval">Chờ duyệt hồ sơ</option>
                    <option value="approved">Đã duyệt</option>
                    <option value="active">Đang hoạt động</option>
                    <option value="locked">Đã bị khóa</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {filteredUsers.map((u) => {
                    const isApproved = u.approved !== false;
                    return (
                      <div
                        key={u.id}
                        className="card card-compact"
                        style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: 'var(--bg)' }}
                      >
                        <div style={{ flex: '1 1 280px' }}>
                          <div className="font-bold text-sm">
                            {u.display_name || '(Chưa đặt tên)'} — <span className="text-muted">{u.email}</span>
                          </div>
                          {u.bio && <p className="text-xs text-secondary" style={{ marginTop: 3 }}>{u.bio}</p>}
                          <div className="chips" style={{ marginTop: 6, gap: 6 }}>
                            {u.city && <span className="badge badge-primary">{u.city}</span>}
                            <span className={`badge ${u.onboarded ? 'badge-ok' : 'badge-warn'}`}>
                              {u.onboarded ? 'Đã có hồ sơ' : 'Chưa xong hồ sơ'}
                            </span>
                            {!u.locked && (
                              <span className={`badge ${isApproved ? 'badge-ok' : 'badge-warn'}`}>
                                {isApproved ? 'Đã duyệt' : 'Chờ duyệt'}
                              </span>
                            )}
                            {u.locked && <span className="badge badge-danger">Đã khóa</span>}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8 }}>
                          {!u.locked && (
                            <button
                              type="button"
                              className={`btn btn-sm ${isApproved ? 'btn-ghost' : 'btn-ok'}`}
                              onClick={async () => {
                                await apiAdminUpdateUser(u.id, { approved: !isApproved });
                                toast(isApproved ? 'Đã hủy duyệt hồ sơ.' : 'Đã duyệt hồ sơ!', 'ok');
                                await loadAll();
                              }}
                            >
                              <Check size={14} />
                              <span>{isApproved ? 'Hủy duyệt' : 'Duyệt'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className={`btn btn-sm ${u.locked ? 'btn-ok' : 'btn-danger'}`}
                            onClick={async () => {
                              await apiAdminUpdateUser(u.id, { locked: !u.locked });
                              toast(u.locked ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.', 'ok');
                              await loadAll();
                            }}
                          >
                            {u.locked ? <Unlock size={14} /> : <Lock size={14} />}
                            <span>{u.locked ? 'Mở khóa' : 'Khóa'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Tab: Reports */}
            {tab === 'reports' && (
              <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <select
                  className="select"
                  style={{ width: 200 }}
                  value={rFilter}
                  onChange={(e) => setRFilter(e.target.value)}
                >
                  <option value="pending">Chờ xử lý</option>
                  <option value="resolved">Đã xử lý</option>
                  <option value="dismissed">Đã bỏ qua</option>
                  <option value="all">Tất cả</option>
                </select>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {!filteredReports.length && <p className="text-sm text-muted">Không có báo cáo nào.</p>}
                  {filteredReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="card card-compact"
                      style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, background: 'var(--bg)' }}
                    >
                      <div style={{ flex: '1 1 280px' }}>
                        <div className="font-bold text-sm">
                          Đối tượng: {rep.reported_email || rep.reported_user_id || 'Không rõ'}
                        </div>
                        <p className="text-sm text-secondary" style={{ marginTop: 4 }}>{rep.reason}</p>
                        <div className="chips" style={{ marginTop: 8, gap: 6 }}>
                          <span className="badge badge-warn">{REPORT_CATEGORIES[rep.category] || 'Khác'}</span>
                          <span className="text-xs text-muted">{formatTimeShort(rep.created_at)}</span>
                        </div>
                      </div>

                      {rep.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-ok btn-sm"
                            onClick={async () => {
                              await apiAdminUpdateReport(rep.id, 'resolved', '');
                              toast('Đã đánh dấu xử lý.', 'ok');
                              await loadAll();
                            }}
                          >
                            Đã xử lý
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={async () => {
                              await apiAdminUpdateReport(rep.id, 'dismissed', '');
                              toast('Đã bỏ qua báo cáo.');
                              await loadAll();
                            }}
                          >
                            Bỏ qua
                          </button>
                          {rep.reported_user_id && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={async () => {
                                if (!confirm('Khóa tài khoản vi phạm này?')) return;
                                await apiAdminUpdateUser(rep.reported_user_id, { locked: true });
                                await apiAdminUpdateReport(rep.id, 'resolved', 'Đã khóa tài khoản vi phạm');
                                toast('Đã khóa tài khoản & đóng báo cáo.', 'ok');
                                await loadAll();
                              }}
                            >
                              Khóa TK
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Tab: Feedback */}
            {tab === 'feedback' && (
              <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <select
                  className="select"
                  style={{ width: 200 }}
                  value={fbFilter}
                  onChange={(e) => setFbFilter(e.target.value)}
                >
                  <option value="pending">Chờ xem</option>
                  <option value="planned">Sắp làm</option>
                  <option value="done">Đã làm</option>
                  <option value="dismissed">Đã đóng</option>
                  <option value="all">Tất cả</option>
                </select>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {!filteredFeedback.length && <p className="text-sm text-muted">Chưa có góp ý nào trong mục này.</p>}
                  {filteredFeedback.map((item) => {
                    const u = userMap.get(item.user_id);
                    const sender = item.is_anonymous
                      ? '🎭 Ẩn danh'
                      : u
                        ? `${u.display_name || '(Chưa tên)'} — ${u.email}`
                        : 'Sinh viên';
                    return (
                      <div
                        key={item.id}
                        className="card card-compact"
                        style={{ display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--bg)' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <span className="badge badge-primary">
                            {FEEDBACK_CATEGORIES[item.category] || 'Góp ý'}
                          </span>
                          <span className="text-xs text-muted">
                            {sender} • {formatTimeShort(item.created_at)}
                          </span>
                        </div>
                        <p className="text-sm">{item.content}</p>
                        {item.admin_reply && (
                          <p className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                            Phản hồi Admin: {item.admin_reply}
                          </p>
                        )}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {['pending', 'planned', 'done', 'dismissed'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              className={`btn btn-sm ${item.status === st ? 'btn-primary' : 'btn-ghost'}`}
                              onClick={async () => {
                                await apiAdminUpdateFeedback(item.id, { status: st });
                                toast('Đã cập nhật trạng thái góp ý.', 'ok');
                                await loadAll();
                              }}
                            >
                              {st}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            onClick={async () => {
                              const reply = prompt('Nhập phản hồi của Admin:', item.admin_reply || '');
                              if (reply === null) return;
                              await apiAdminUpdateFeedback(item.id, { admin_reply: reply.trim() });
                              toast('Đã lưu phản hồi!', 'ok');
                              await loadAll();
                            }}
                          >
                            Phản hồi
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={async () => {
                              if (!confirm('Xóa góp ý này?')) return;
                              await apiAdminDeleteFeedback(item.id);
                              toast('Đã xóa góp ý.');
                              await loadAll();
                            }}
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <ToastStack />
    </div>
  );
}

export default function AdminApp() {
  return (
    <ToastProvider>
      <AdminDashboard />
    </ToastProvider>
  );
}
