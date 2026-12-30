/* ==========================================================================
   OnboardingPage — Create or Edit Student Dating Profile (Up to 4 photos)
   ========================================================================== */
import React, { useMemo, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import Avatar from '../components/common/Avatar';
import { useAppStore } from '../hooks/useAppStore';
import { useToast } from '../hooks/useToast';
import { INTERESTS_LIST, INTEREST_EMOJIS, SUPPORTED_SCHOOLS } from '../utils/constants';
import { compressImage, getProfilePhotos } from '../utils/formatters';

export default function OnboardingPage({ isEdit = false }) {
  const { demoMode, profile, schools, saveProfile, setEditingProfile } = useAppStore();
  const { toast } = useToast();

  const schoolList = schools.length ? schools : SUPPORTED_SCHOOLS;

  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [birthYear, setBirthYear] = useState(String(profile?.birth_year || 2005));
  const [yearOfStudy, setYearOfStudy] = useState(String(profile?.year_of_study || 2));
  const [gender, setGender] = useState(profile?.gender || 'nu');
  const [seeking, setSeeking] = useState(profile?.seeking || 'tat_ca');
  const [city, setCity] = useState(profile?.city || 'Đà Nẵng');
  const [schoolDomain, setSchoolDomain] = useState(profile?.school_domain || '');
  const [major, setMajor] = useState(profile?.major || '');
  const [heightCm, setHeightCm] = useState(profile?.height_cm ? String(profile.height_cm) : '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [interests, setInterests] = useState(Array.isArray(profile?.interests) ? [...profile.interests] : []);
  const [albumItems, setAlbumItems] = useState(() => getProfilePhotos(profile).map((url) => ({ url })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const citySchools = useMemo(() => schoolList.filter((s) => s.city === city), [schoolList, city]);

  const toggleInterest = (item) => {
    setInterests((prev) => {
      if (prev.includes(item)) return prev.filter((x) => x !== item);
      if (prev.length >= 6) {
        toast('Chọn tối đa 6 sở thích nhé.');
        return prev;
      }
      return [...prev, item];
    });
  };

  const handlePhotoUpload = async (e, replaceFirst = false) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return toast('Vui lòng chọn đúng file ảnh.', 'bad');
    if (!replaceFirst && albumItems.length >= 4) return toast('Tối đa 4 ảnh/hồ sơ.', 'bad');
    try {
      const { file: compressed, dataUrl } = await compressImage(file, 880, 0.84);
      setAlbumItems((prev) => {
        if (replaceFirst) {
          const next = [...prev];
          if (next.length) next[0] = { file: compressed, dataUrl };
          else next.push({ file: compressed, dataUrl });
          return next;
        }
        return [...prev, { file: compressed, dataUrl }].slice(0, 4);
      });
      toast(`Đã thêm ảnh (${Math.round(compressed.size / 1024)} KB).`, 'ok');
    } catch (err) {
      toast(err.message || 'Không xử lý được ảnh.', 'bad');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const maxYear = new Date().getFullYear() - 18;
    const by = Number(birthYear);
    if (displayName.trim().length < 2) return setError('Tên hiển thị cần ít nhất 2 ký tự.');
    if (!Number.isInteger(by) || by < 1980 || by > maxYear) {
      return setError(`Năm sinh hợp lệ từ 1980 đến ${maxYear} (đủ 18 tuổi).`);
    }
    const hVal = heightCm.trim() ? Number(heightCm) : null;
    if (hVal !== null && (!Number.isInteger(hVal) || hVal < 120 || hVal > 230)) {
      return setError('Chiều cao hợp lệ từ 120 đến 230 cm.');
    }
    const validSchool = citySchools.find((s) => s.domain === schoolDomain);
    if (!validSchool) return setError('Vui lòng chọn trường học phù hợp với khu vực.');

    setSaving(true);
    try {
      await saveProfile(
        {
          display_name: displayName.trim(),
          birth_year: by,
          year_of_study: Number(yearOfStudy),
          gender,
          seeking,
          city,
          school_domain: schoolDomain,
          major: major.trim() || null,
          height_cm: hVal,
          bio: bio.trim() || null,
          interests,
        },
        albumItems
      );
    } catch (err) {
      setError(err.message || 'Không lưu được hồ sơ.');
    } finally {
      setSaving(false);
    }
  };

  const previewAvatar = albumItems[0]?.dataUrl || albumItems[0]?.url || profile?.avatar_url;

  return (
    <AuthLayout demoMode={demoMode}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800 }}>
              {isEdit ? 'Chỉnh sửa hồ sơ' : 'Hoàn thiện hồ sơ sinh viên'}
            </h2>
            <p className="text-xs text-muted">Giúp mọi người hiểu rõ phong cách và sở thích của bạn</p>
          </div>
          {isEdit && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingProfile(false)}>
              Hủy
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* Main Avatar + 4-Photo Album */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
            <Avatar profile={{ ...profile, display_name: displayName, avatar_url: previewAvatar }} size={72} ring />
            <div style={{ flex: 1 }}>
              <label className="btn btn-soft btn-sm" style={{ cursor: 'pointer' }}>
                <ImagePlus size={15} />
                <span>Đổi ảnh chính</span>
                <input type="file" accept="image/*" hidden onChange={(e) => handlePhotoUpload(e, true)} />
              </label>
              <p className="text-xs text-muted" style={{ marginTop: 6 }}>
                Tự động tối ưu dung lượng (tối đa 4 ảnh hồ sơ).
              </p>
            </div>
          </div>

          <div className="field">
            <label>Album ảnh hồ sơ ({albumItems.length}/4)</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {albumItems.map((it, idx) => (
                <div
                  key={idx}
                  style={{
                    position: 'relative',
                    aspectRatio: '3 / 4',
                    borderRadius: 'var(--r-sm)',
                    overflow: 'hidden',
                    border: '1px solid var(--border)',
                  }}
                >
                  <img src={it.dataUrl || it.url} alt={`Ảnh ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  {idx === 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 4,
                        left: 4,
                        padding: '2px 6px',
                        borderRadius: 6,
                        background: 'var(--primary)',
                        color: '#fff',
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    >
                      Chính
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setAlbumItems((prev) => prev.filter((_, i) => i !== idx))}
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      width: 22,
                      height: 22,
                      borderRadius: 99,
                      background: 'rgba(0,0,0,0.65)',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
              {albumItems.length < 4 && (
                <label
                  style={{
                    aspectRatio: '3 / 4',
                    borderRadius: 'var(--r-sm)',
                    border: '2px dashed var(--border-strong)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  <ImagePlus size={18} />
                  <span>Thêm ảnh</span>
                  <input type="file" accept="image/*" hidden onChange={(e) => handlePhotoUpload(e, false)} />
                </label>
              )}
            </div>
          </div>

          <div className="field">
            <label>Tên hiển thị *</label>
            <input
              className="input"
              required
              minLength={2}
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="VD: Minh Anh"
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Năm sinh *</label>
              <input
                className="input"
                type="number"
                required
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Sinh viên năm</label>
              <select className="select" value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)}>
                <option value="1">Năm 1</option>
                <option value="2">Năm 2</option>
                <option value="3">Năm 3</option>
                <option value="4">Năm 4</option>
                <option value="5">Năm 5</option>
                <option value="6">Năm 6 / Sau ĐH</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Giới tính *</label>
              <select className="select" value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="nu">Nữ</option>
                <option value="nam">Nam</option>
                <option value="khac">Khác</option>
              </select>
            </div>
            <div className="field">
              <label>Muốn kết nối với</label>
              <select className="select" value={seeking} onChange={(e) => setSeeking(e.target.value)}>
                <option value="tat_ca">Tất cả</option>
                <option value="nam">Nam</option>
                <option value="nu">Nữ</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Khu vực *</label>
              <select
                className="select"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setSchoolDomain('');
                }}
              >
                <option value="Huế">Huế</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
              </select>
            </div>
            <div className="field">
              <label>Chiều cao (cm)</label>
              <input
                className="input"
                type="number"
                min={120}
                max={230}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="VD: 165"
              />
            </div>
          </div>

          <div className="field">
            <label>Trường học *</label>
            <select className="select" value={schoolDomain} onChange={(e) => setSchoolDomain(e.target.value)} required>
              <option value="">Chọn trường đại học</option>
              {citySchools.map((s) => (
                <option key={s.domain} value={s.domain}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Ngành học</label>
            <input
              className="input"
              maxLength={80}
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              placeholder="VD: CNTT, Ngôn ngữ Anh, Marketing..."
            />
          </div>

          <div className="field">
            <label>Giới thiệu bản thân ({bio.length}/400)</label>
            <textarea
              className="textarea"
              maxLength={400}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Sở thích, quán cà phê yêu thích hoặc điều bạn mong muốn tìm kiếm..."
            />
          </div>

          <div className="field">
            <label>Sở thích ({interests.length}/6)</label>
            <div className="chips">
              {INTERESTS_LIST.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`chip ${interests.includes(item) ? 'active' : ''}`}
                  style={{ fontSize: 12.5, padding: '6px 11px' }}
                  onClick={() => toggleInterest(item)}
                >
                  <span>{INTEREST_EMOJIS[item] || '✨'}</span>
                  <span>{item}</span>
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-gradient btn-full" disabled={saving}>
            {saving ? 'Đang lưu hồ sơ...' : 'Lưu hồ sơ'}
          </button>

          {error && (
            <p className="text-sm" style={{ color: 'var(--danger)', fontWeight: 700, marginTop: 10 }}>
              {error}
            </p>
          )}
        </form>
      </div>
    </AuthLayout>
  );
}
