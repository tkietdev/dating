/* ==========================================================================
   CreateStoryModal — Add a 24h Story to the Stories Bar
   ========================================================================== */
import React, { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useToast } from '../../hooks/useToast';
import { compressImage } from '../../utils/formatters';

const STORY_PRESETS = [
  'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80',
];

export default function CreateStoryModal() {
  const { showCreateStory, setShowCreateStory, createStory } = useAppStore();
  const { toast } = useToast();

  const [mediaUrl, setMediaUrl] = useState(STORY_PRESETS[0]);
  const [caption, setCaption] = useState('');

  if (!showCreateStory) return null;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const { dataUrl } = await compressImage(file, 900, 0.84);
      setMediaUrl(dataUrl);
    } catch (err) {
      toast(err.message || 'Không tải được ảnh.', 'bad');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await createStory({ media_url: mediaUrl, caption });
    setCaption('');
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowCreateStory(false);
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 400 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800 }}>Thêm tin 24h</h3>
          <button type="button" className="icon-circle" style={{ width: 34, height: 34 }} onClick={() => setShowCreateStory(false)}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ position: 'relative', height: 240, borderRadius: 'var(--r-lg)', overflow: 'hidden', marginBottom: 12 }}>
            <img src={mediaUrl} alt="Xem trước story" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <label className="btn btn-primary btn-sm" style={{ position: 'absolute', bottom: 10, right: 10, cursor: 'pointer' }}>
              <ImagePlus size={15} />
              <span>Chọn ảnh</span>
              <input type="file" accept="image/*" hidden onChange={handleFile} />
            </label>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {STORY_PRESETS.map((url, idx) => (
              <button
                key={url}
                type="button"
                onClick={() => setMediaUrl(url)}
                style={{
                  flex: 1,
                  height: 46,
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: mediaUrl === url ? '2.5px solid var(--primary)' : '1px solid var(--border)',
                }}
              >
                <img src={url} alt={`Mẫu ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </button>
            ))}
          </div>

          <div className="field">
            <label>Dòng trạng thái</label>
            <input
              className="input"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={140}
              placeholder="Hôm nay bạn đang ở đâu? ☕✨"
            />
          </div>

          <button type="submit" className="btn btn-gradient btn-full">
            Chia sẻ Story ngay
          </button>
        </form>
      </div>
    </div>
  );
}
