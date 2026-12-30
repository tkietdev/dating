/* ==========================================================================
   ReportModal — Report Violation (Preserves full existing feature)
   ========================================================================== */
import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useToast } from '../../hooks/useToast';
import { apiReport } from '../../services/api';
import { REPORT_CATEGORIES } from '../../utils/constants';

export default function ReportModal() {
  const { user, reportTarget, setReportTarget } = useAppStore();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('anh_khong_phu_hop');
  const [reason, setReason] = useState('');

  if (!reportTarget) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (reason.trim().length < 3) return toast('Mô tả ít nhất 3 ký tự nhé.', 'bad');
    try {
      await apiReport(user.id, {
        reported_user_id: reportTarget.userId || null,
        reported_email: reportTarget.userId ? reportTarget.label : email.trim() || null,
        category,
        reason: reason.trim(),
      });
      setEmail('');
      setReason('');
      setReportTarget(null);
      toast('Đã gửi báo cáo. Quản trị viên sẽ xem xét.', 'ok');
    } catch (err) {
      toast(err.message || 'Không gửi được báo cáo.', 'bad');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setReportTarget(null);
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 420 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flag size={18} color="var(--danger)" />
            Báo cáo vi phạm
          </h3>
          <button type="button" className="icon-circle" style={{ width: 32, height: 32 }} onClick={() => setReportTarget(null)}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {!reportTarget.userId && (
            <div className="field">
              <label>Email hoặc tên người dùng</label>
              <input
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="VD: ten@gmail.com hoặc tên hiển thị"
              />
            </div>
          )}

          <div className="field">
            <label>Loại vi phạm</label>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {Object.entries(REPORT_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Mô tả chi tiết *</label>
            <textarea
              className="textarea"
              required
              minLength={3}
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Mô tả rõ vấn đề bạn gặp phải..."
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full">
            Gửi báo cáo
          </button>
        </form>
      </div>
    </div>
  );
}
