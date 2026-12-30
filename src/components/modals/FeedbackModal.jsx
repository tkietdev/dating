/* ==========================================================================
   FeedbackModal — Hộp góp ý cho VibeDate (Preserves full existing feature)
   ========================================================================== */
import React, { useEffect, useState } from 'react';
import { Lightbulb, Send, X } from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useToast } from '../../hooks/useToast';
import { apiGetMyFeedback, apiSubmitFeedback } from '../../services/api';
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUS } from '../../utils/constants';

export default function FeedbackModal() {
  const { user, showFeedback, setShowFeedback } = useAppStore();
  const { toast } = useToast();

  const [category, setCategory] = useState('tinh_nang');
  const [content, setContent] = useState('');
  const [isAnon, setIsAnon] = useState(false);
  const [list, setList] = useState([]);

  const loadList = async () => {
    if (!user?.id) return;
    const data = await apiGetMyFeedback(user.id);
    setList(data);
  };

  useEffect(() => {
    if (showFeedback) loadList();
  }, [showFeedback]);

  if (!showFeedback) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (content.trim().length < 5) return toast('Nhập tối thiểu 5 ký tự nhé!', 'bad');
    try {
      await apiSubmitFeedback(user.id, { category, content: content.trim(), is_anonymous: isAnon });
      setContent('');
      toast('Cảm ơn bạn đã gửi góp ý! 💡', 'ok');
      loadList();
    } catch (err) {
      toast(err.message || 'Không gửi được góp ý.', 'bad');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowFeedback(false);
      }}
    >
      <div className="modal-sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lightbulb size={18} color="var(--primary)" />
            Hộp góp ý
          </h3>
          <button type="button" className="icon-circle" style={{ width: 32, height: 32 }} onClick={() => setShowFeedback(false)}>
            <X size={16} />
          </button>
        </div>
        <p className="text-secondary text-sm" style={{ marginBottom: 14 }}>
          Đề xuất tính năng mới, báo lỗi hoặc góp ý giao diện để VibeDate ngày càng xịn hơn!
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Chủ đề</label>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {Object.entries(FEEDBACK_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Nội dung góp ý *</label>
            <textarea
              className="textarea"
              required
              minLength={5}
              maxLength={1000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Ví dụ: Thêm chế độ gọi video, thêm filter theo khoa..."
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, marginBottom: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={isAnon} onChange={(e) => setIsAnon(e.target.checked)} />
            <span>Gửi góp ý <strong>ẩn danh</strong></span>
          </label>
          <button type="submit" className="btn btn-primary btn-full">
            <Send size={15} />
            <span>Gửi góp ý</span>
          </button>
        </form>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
          <div className="font-bold text-sm" style={{ marginBottom: 10 }}>
            Góp ý bạn đã gửi ({list.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 190, overflowY: 'auto' }}>
            {!list.length && <p className="text-xs text-muted">Bạn chưa gửi góp ý nào.</p>}
            {list.map((item) => {
              const st = FEEDBACK_STATUS[item.status] || { label: 'Chờ xem', tone: 'warn' };
              return (
                <div key={item.id} className="card card-compact" style={{ padding: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span className="text-xs text-muted">{FEEDBACK_CATEGORIES[item.category] || 'Góp ý'}</span>
                    <span className={`badge badge-${st.tone}`}>{st.label}</span>
                  </div>
                  <p className="text-sm">{item.content}</p>
                  {item.admin_reply && (
                    <p className="text-xs" style={{ marginTop: 6, color: 'var(--primary)', fontWeight: 600 }}>
                      Admin: {item.admin_reply}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
