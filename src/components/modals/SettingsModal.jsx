/* ==========================================================================
   SettingsModal — Theme, Notifications, Sound, Feedback, Report, Account
   ========================================================================== */
import React, { useState } from 'react';
import {
  Bell,
  Flag,
  Lightbulb,
  LogOut,
  Shield,
  ShieldCheck,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useTheme } from '../../hooks/useTheme';
import { useToast } from '../../hooks/useToast';
import { isSoundEnabled, playNotifSound, setSoundEnabled } from '../../utils/sound';

export default function SettingsModal() {
  const {
    isAdmin,
    showSettings,
    setShowSettings,
    setShowFeedback,
    setReportTarget,
    setShowPolicy,
    logout,
    deleteAccount,
  } = useAppStore();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const [notifPerm, setNotifPerm] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  if (!showSettings) return null;

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) {
      playNotifSound('msg');
      toast('Đã bật âm thanh thông báo.', 'ok');
    } else {
      toast('Đã tắt âm thanh thông báo.');
    }
  };

  const requestNotif = async () => {
    if (typeof Notification === 'undefined') {
      toast('Trình duyệt không hỗ trợ thông báo.', 'bad');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      playNotifSound('msg');
      toast('Đã bật thông báo tin nhắn!', 'ok');
    } else {
      toast('Trình duyệt chưa cho phép thông báo.', 'bad');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowSettings(false);
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800 }}>Cài đặt &amp; Tài khoản</h3>
          <button type="button" className="icon-circle" style={{ width: 32, height: 32 }} onClick={() => setShowSettings(false)}>
            <X size={16} />
          </button>
        </div>

        <div
          className="card card-compact"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}
        >
          <span className="font-bold text-sm">Giao diện hiển thị</span>
          <select
            className="select"
            style={{ width: 'auto', padding: '6px 12px' }}
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
          >
            <option value="auto">Tự động</option>
            <option value="light">Sáng</option>
            <option value="dark">Tối</option>
          </select>
        </div>

        <button type="button" className="btn btn-soft btn-full" onClick={requestNotif}>
          <Bell size={16} />
          <span>
            {notifPerm === 'granted'
              ? 'Thông báo tin nhắn: Đang bật ✓'
              : notifPerm === 'denied'
                ? 'Trình duyệt đang chặn thông báo'
                : 'Bật thông báo tin nhắn'}
          </span>
        </button>

        <button type="button" className="btn btn-ghost btn-full" onClick={toggleSound}>
          {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          <span>Âm thanh thông báo: {soundOn ? 'Bật' : 'Tắt'}</span>
        </button>

        <button
          type="button"
          className="btn btn-soft btn-full"
          onClick={() => {
            setShowSettings(false);
            setShowFeedback(true);
          }}
        >
          <Lightbulb size={16} />
          <span>Hộp góp ý cho VibeDate</span>
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-full"
          onClick={() => {
            setShowSettings(false);
            setReportTarget({ userId: null, label: '' });
          }}
        >
          <Flag size={16} />
          <span>Gửi báo cáo vi phạm</span>
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-full"
          onClick={() => {
            setShowSettings(false);
            setShowPolicy(true);
          }}
        >
          <Shield size={16} />
          <span>Quy định &amp; Quyền riêng tư</span>
        </button>

        {isAdmin && (
          <a href="/admin.html" className="btn btn-outline btn-full">
            <ShieldCheck size={16} />
            <span>Mở trang Quản trị</span>
          </a>
        )}

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4px 0' }} />

        <button type="button" className="btn btn-ghost btn-full" onClick={logout}>
          <LogOut size={16} />
          <span>Đăng xuất</span>
        </button>

        <button
          type="button"
          className="btn btn-danger btn-full"
          onClick={() => {
            if (confirm('Xóa tài khoản vĩnh viễn? Toàn bộ hồ sơ, tương hợp và tin nhắn sẽ bị xóa.')) {
              deleteAccount();
            }
          }}
        >
          <Trash2 size={16} />
          <span>Xóa tài khoản vĩnh viễn</span>
        </button>
      </div>
    </div>
  );
}
