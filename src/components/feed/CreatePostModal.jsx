/* ==========================================================================
   CreatePostModal — Create Photo/Video Post for Home Feed
   ========================================================================== */
import React, { useState } from 'react';
import { ImagePlus, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useToast } from '../../hooks/useToast';
import { compressImage } from '../../utils/formatters';

const VIBE_PRESETS = [
  '☕ Tìm bạn cà phê',
  '🌅 Chill cuối tuần',
  '💻 Study & Chill',
  '🏃 Thể thao cùng nhau',
  '🎬 Rủ đi xem phim',
  '✨ Khoảnh khắc',
];

const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=80',
];

export default function CreatePostModal() {
  const { showCreatePost, setShowCreatePost, createPost, profile } = useAppStore();
  const { toast } = useToast();

  const [mediaUrl, setMediaUrl] = useState(SAMPLE_PHOTOS[0]);
  const [mediaType, setMediaType] = useState('image');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState(profile?.city || 'Đà Nẵng');
  const [vibe, setVibe] = useState(VIBE_PRESETS[0]);
  const [tagsRaw, setTagsRaw] = useState('#VibeDate #HueDaNang');
  const [submitting, setSubmitting] = useState(false);

  if (!showCreatePost) return null;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type.startsWith('video/')) {
      setMediaType('video');
      setMediaUrl(URL.createObjectURL(file));
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast('Vui lòng chọn file ảnh hoặc video.', 'bad');
      return;
    }
    try {
      const { dataUrl } = await compressImage(file, 960, 0.84);
      setMediaType('image');
      setMediaUrl(dataUrl);
    } catch (err) {
      toast(err.message || 'Không xử lý được ảnh.', 'bad');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!mediaUrl.trim()) return toast('Vui lòng chọn ảnh hoặc dán link ảnh.', 'bad');
    if (caption.trim().length < 2) return toast('Nhập mô tả ngắn cho bài viết nhé!', 'bad');
    setSubmitting(true);
    try {
      const tags = tagsRaw
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);
      await createPost({ media_url: mediaUrl, media_type: mediaType, caption, location, vibe, tags });
      setCaption('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowCreatePost(false);
      }}
    >
      <div className="modal-sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color="var(--primary)" />
            Đăng khoảnh khắc mới
          </h3>
          <button type="button" className="icon-circle" style={{ width: 34, height: 34 }} onClick={() => setShowCreatePost(false)}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Media Preview */}
          <div
            style={{
              position: 'relative',
              borderRadius: 'var(--r-md)',
              overflow: 'hidden',
              height: 210,
              background: 'var(--bg-subtle)',
              marginBottom: 12,
            }}
          >
            {mediaType === 'video' ? (
              <video src={mediaUrl} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <img src={mediaUrl} alt="Xem trước" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
            <label
              className="btn btn-primary btn-sm"
              style={{ position: 'absolute', bottom: 10, right: 10, cursor: 'pointer' }}
            >
              <ImagePlus size={15} />
              <span>Tải ảnh / video</span>
              <input type="file" accept="image/*,video/*" hidden onChange={handleFile} />
            </label>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {SAMPLE_PHOTOS.map((url, i) => (
              <button
                key={url}
                type="button"
                onClick={() => {
                  setMediaType('image');
                  setMediaUrl(url);
                }}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: mediaUrl === url ? '2.5px solid var(--primary)' : '1px solid var(--border)',
                }}
              >
                <img src={url} alt={`Mẫu ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </button>
            ))}
          </div>

          <div className="field">
            <label>Hoặc dán link ảnh (https://...)</label>
            <input
              className="input"
              value={mediaUrl.startsWith('data:') ? '' : mediaUrl}
              onChange={(e) => {
                setMediaType('image');
                setMediaUrl(e.target.value);
              }}
              placeholder="https://images.unsplash.com/..."
            />
          </div>

          <div className="field">
            <label>Vibe của bài đăng</label>
            <div className="chips">
              {VIBE_PRESETS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`chip ${vibe === item ? 'active' : ''}`}
                  style={{ fontSize: 12, padding: '6px 10px' }}
                  onClick={() => setVibe(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Nội dung *</label>
            <textarea
              className="textarea"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={400}
              required
              placeholder="Chia sẻ một khoảnh khắc hoặc rủ bạn đi cà phê cuối tuần..."
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Địa điểm</label>
              <input
                className="input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="VD: Cầu Rồng, Đà Nẵng"
              />
            </div>
            <div className="field">
              <label>Hashtags</label>
              <input
                className="input"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="#Cafe #DaNang"
              />
            </div>
          </div>

          <button type="submit" className="btn btn-gradient btn-full" disabled={submitting}>
            {submitting ? 'Đang đăng...' : 'Đăng lên bảng tin'}
          </button>
        </form>
      </div>
    </div>
  );
}
