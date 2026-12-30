/* ==========================================================================
   PolicyModal — Community Rules & Privacy Policy
   ========================================================================== */
import React from 'react';
import { Shield, X } from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';

export default function PolicyModal() {
  const { showPolicy, setShowPolicy } = useAppStore();
  if (!showPolicy) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowPolicy(false);
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="var(--primary)" />
            Quy định &amp; Quyền riêng tư
          </h3>
          <button type="button" className="icon-circle" style={{ width: 32, height: 32 }} onClick={() => setShowPolicy(false)}>
            <X size={16} />
          </button>
        </div>

        <p className="text-sm text-secondary">
          <strong>1. Độ tuổi &amp; đối tượng:</strong> Chỉ dành cho sinh viên từ đủ 18 tuổi trở lên có tài khoản Gmail hợp lệ tại Huế &amp; Đà Nẵng.
        </p>
        <p className="text-sm text-secondary">
          <strong>2. Bảo mật email:</strong> Email Gmail chỉ dùng để xác thực tài khoản và không bao giờ hiển thị công khai trên thẻ khám phá hay cho người dùng khác.
        </p>
        <p className="text-sm text-secondary">
          <strong>3. An toàn cộng đồng:</strong> Tôn trọng lẫn nhau. Nghiêm cấm quấy rối, giả mạo danh tính, nội dung phản cảm hoặc lừa đảo. Tài khoản vi phạm sẽ bị khóa.
        </p>
        <p className="text-sm text-secondary">
          <strong>4. Quyền dữ liệu:</strong> Bạn có thể chỉnh sửa hồ sơ hoặc xóa vĩnh viễn tài khoản bất cứ lúc nào trong phần Cài đặt.
        </p>

        <button type="button" className="btn btn-primary btn-full" onClick={() => setShowPolicy(false)}>
          Đã hiểu
        </button>
      </div>
    </div>
  );
}
