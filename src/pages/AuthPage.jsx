/* ==========================================================================
   AuthPage — Gmail OTP Sign-in, Supported Schools & 1-Click Local Demo
   ========================================================================== */
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Mail, Search, ShieldCheck, Sparkles } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import { useAppStore } from '../hooks/useAppStore';
import { useToast } from '../hooks/useToast';
import { apiSendOtp, apiVerifyOtp } from '../services/api';
import { SUPPORTED_SCHOOLS } from '../utils/constants';

export default function AuthPage() {
  const { demoMode, schools, hydrateSession, quickDemoEnter, setShowPolicy } = useAppStore();
  const { toast } = useToast();

  const [step, setStep] = useState('email'); // email | otp
  const [schoolCity, setSchoolCity] = useState('all');
  const [schoolQuery, setSchoolQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('Đà Nẵng');

  const [email, setEmail] = useState('');
  const [ageOk, setAgeOk] = useState(true);
  const [otpCode, setOtpCode] = useState('');
  const [demoHint, setDemoHint] = useState('');
  const [resendLeft, setResendLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const schoolList = schools.length ? schools : SUPPORTED_SCHOOLS;

  const filteredSchools = useMemo(() => {
    const q = schoolQuery.trim().toLowerCase();
    return schoolList.filter((s) => {
      if (schoolCity !== 'all' && s.city !== schoolCity) return false;
      if (q && !`${s.name} ${s.city}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [schoolList, schoolCity, schoolQuery]);

  useEffect(() => {
    if (resendLeft <= 0) return;
    const t = setTimeout(() => setResendLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendLeft]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    const clean = email.trim().toLowerCase();
    const m = clean.match(/^[a-z0-9._-]+@([a-z0-9.-]+)$/);
    if (!m) return setError('Vui lòng nhập địa chỉ email hợp lệ.');
    if (m[1] !== 'gmail.com') return setError('Vui lòng sử dụng địa chỉ Gmail (@gmail.com).');
    if (!ageOk) return setError('Bạn cần xác nhận đủ 18 tuổi trở lên và đồng ý quy định.');

    setLoading(true);
    try {
      const res = await apiSendOtp(clean, true);
      setEmail(clean);
      setDemoHint(res.demoCode || '');
      setOtpCode('');
      setStep('otp');
      setResendLeft(60);
    } catch (err) {
      setError(err.message || 'Không gửi được mã xác thực.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await apiSendOtp(email, true);
      if (res.demoCode) setDemoHint(res.demoCode);
      setResendLeft(60);
      toast('Đã gửi lại mã xác thực.', 'ok');
    } catch (err) {
      toast(err.message || 'Không gửi lại được mã.', 'bad');
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    const cleanCode = otpCode.trim();
    if (!/^\d{6,8}$/.test(cleanCode)) return setError('Vui lòng nhập đủ mã gồm 6–8 chữ số.');
    setLoading(true);
    try {
      await apiVerifyOtp(email, cleanCode, selectedCity);
      await hydrateSession(schoolList);
    } catch (err) {
      setError(err.message || 'Mã xác thực không hợp lệ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout demoMode={demoMode}>
      {step === 'email' ? (
        <>
          <div style={{ textAlign: 'center', padding: '6px 0' }}>
            <span className="badge badge-primary" style={{ marginBottom: 8 }}>
              Huế &amp; Đà Nẵng • 18+ Students
            </span>
            <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>
              Tìm bạn cùng tần số
            </h1>
            <p className="text-secondary text-sm" style={{ marginTop: 6 }}>
              Kết hợp mạng xã hội khoảnh khắc &amp; hẹn hò thông minh cho sinh viên Miền Trung.
            </p>
          </div>

          {demoMode && (
            <button
              type="button"
              className="btn btn-gradient btn-full"
              style={{ padding: '14px 20px', fontSize: 15 }}
              onClick={quickDemoEnter}
            >
              <Sparkles size={18} />
              <span>Trải nghiệm ngay (Vào nhanh chế độ Demo)</span>
            </button>
          )}

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800 }}>Trường được hỗ trợ</h3>
              <span className="badge badge-primary">{filteredSchools.length} trường</span>
            </div>

            <div className="chips" style={{ marginBottom: 10 }}>
              {[
                ['all', 'Tất cả'],
                ['Huế', 'Huế'],
                ['Đà Nẵng', 'Đà Nẵng'],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  className={`chip ${schoolCity === val ? 'active' : ''}`}
                  style={{ padding: '5px 12px', fontSize: 12.5 }}
                  onClick={() => setSchoolCity(val)}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="search-input-wrap" style={{ marginBottom: 10 }}>
              <Search size={16} />
              <input
                className="input"
                type="search"
                value={schoolQuery}
                onChange={(e) => setSchoolQuery(e.target.value)}
                placeholder="Tìm tên trường đại học..."
                style={{ paddingTop: 9, paddingBottom: 9, fontSize: 13.5 }}
              />
            </div>

            <div
              style={{
                maxHeight: 150,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                marginBottom: 16,
                paddingRight: 4,
              }}
            >
              {filteredSchools.map((s) => (
                <button
                  key={s.domain}
                  type="button"
                  onClick={() => setSelectedCity(s.city)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 'var(--r-sm)',
                    background: selectedCity === s.city ? 'var(--primary-soft)' : 'var(--bg)',
                    border: '1px solid var(--border)',
                    fontSize: 13,
                    textAlign: 'left',
                  }}
                >
                  <span className="truncate font-bold">{s.name}</span>
                  <span className={`badge ${s.city === 'Huế' ? 'badge-primary' : 'badge-ok'}`}>
                    {s.city === 'Huế' ? 'Huế' : 'ĐN'}
                  </span>
                </button>
              ))}
            </div>

            <form onSubmit={handleSendOtp} noValidate>
              <div className="field">
                <label htmlFor="auth-email">Đăng nhập / Đăng ký bằng Gmail</label>
                <div className="search-input-wrap">
                  <Mail size={16} />
                  <input
                    id="auth-email"
                    className="input"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tenban@gmail.com"
                    autoComplete="email"
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 9,
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  marginBottom: 14,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={ageOk}
                  onChange={(e) => setAgeOk(e.target.checked)}
                  style={{ marginTop: 3 }}
                />
                <span>
                  Tôi đủ <strong>18 tuổi trở lên</strong> và đồng ý với{' '}
                  <button
                    type="button"
                    style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'underline' }}
                    onClick={() => setShowPolicy(true)}
                  >
                    Quy định &amp; Quyền riêng tư
                  </button>
                  .
                </span>
              </label>

              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? 'Đang gửi mã...' : 'Gửi mã xác thực OTP'}
              </button>

              {error && (
                <p className="text-sm" style={{ color: 'var(--danger)', fontWeight: 700, marginTop: 10 }}>
                  {error}
                </p>
              )}
            </form>
          </div>

          <p className="text-xs text-muted" style={{ textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <ShieldCheck size={14} color="var(--primary)" />
            Email chỉ dùng xác thực sinh viên và không bao giờ hiển thị công khai.
          </p>
        </>
      ) : (
        <div className="card">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginBottom: 12 }}
            onClick={() => {
              setStep('email');
              setError('');
            }}
          >
            <ArrowLeft size={15} />
            <span>Đổi email</span>
          </button>

          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Nhập mã xác thực</h2>
          <p className="text-secondary text-sm" style={{ marginBottom: 14 }}>
            Mã OTP đã được gửi tới <strong>{email}</strong>.
          </p>

          {demoHint && (
            <div
              className="badge badge-warn"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '10px 12px',
                borderRadius: 'var(--r-sm)',
                marginBottom: 14,
                fontSize: 13,
              }}
            >
              Mã xem thử cục bộ: <strong style={{ marginLeft: 4 }}>{demoHint}</strong>
            </div>
          )}

          <form onSubmit={handleVerifyOtp} noValidate>
            <div className="field">
              <label htmlFor="otp-code">Mã xác thực (6–8 chữ số)</label>
              <input
                id="otp-code"
                className="input"
                inputMode="numeric"
                maxLength={8}
                autoComplete="one-time-code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="000000"
                style={{
                  textAlign: 'center',
                  fontSize: 24,
                  letterSpacing: '0.26em',
                  fontWeight: 800,
                }}
              />
            </div>

            <button type="submit" className="btn btn-gradient btn-full" disabled={loading}>
              {loading ? 'Đang kiểm tra...' : 'Xác nhận & Tiếp tục'}
            </button>
          </form>

          <button
            type="button"
            className="btn btn-soft btn-sm btn-full"
            style={{ marginTop: 10 }}
            disabled={resendLeft > 0}
            onClick={handleResend}
          >
            {resendLeft > 0 ? `Gửi lại mã (${resendLeft}s)` : 'Gửi lại mã mới'}
          </button>

          {error && (
            <p className="text-sm" style={{ color: 'var(--danger)', fontWeight: 700, marginTop: 10 }}>
              {error}
            </p>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
