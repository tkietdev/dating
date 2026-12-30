/* ==========================================================================
   AuthLayout — Clean centered layout for Auth, OTP & Onboarding screens
   ========================================================================== */
import React from 'react';
import { Flame, Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export default function AuthLayout({ children, demoMode }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="brand-row" style={{ padding: 0 }}>
            <div className="brand-logo">
              <Flame size={21} fill="currentColor" />
            </div>
            <div>
              <div className="brand-title">VibeDate</div>
              <div className="brand-sub">Huế &amp; Đà Nẵng Students</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-circle"
            onClick={toggleTheme}
            title="Đổi giao diện Sáng / Tối"
            aria-label="Đổi giao diện"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        {demoMode && (
          <div className="demo-ribbon" style={{ borderRadius: 'var(--r-md)' }}>
            ✨ Chế độ Demo cục bộ — trải nghiệm đầy đủ tính năng ngay lập tức
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
