/* ==========================================================================
   IntroLikeModal — Hinge-style Like with Opening Message
   ========================================================================== */
import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';

export default function IntroLikeModal() {
  const { introLikeTarget, setIntroLikeTarget, swipeUser } = useAppStore();
  const [text, setText] = useState('');

  if (!introLikeTarget) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    await swipeUser(introLikeTarget, true, { intro: text });
    setText('');
    setIntroLikeTarget(null);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIntroLikeTarget(null);
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 420 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h3 style={{ fontSize: 17, fontWeight: 800 }}>
            Gửi lời chào tới {introLikeTarget.display_name} 💌
          </h3>
          <button type="button" className="icon-circle" style={{ width: 32, height: 32 }} onClick={() => setIntroLikeTarget(null)}>
            <X size={16} />
          </button>
        </div>
        <p className="text-secondary text-sm" style={{ marginBottom: 14 }}>
          Người ấy sẽ thấy lời mở đầu của bạn trong mục <strong>Đã thích bạn</strong>. Nếu họ đồng ý, hai bạn sẽ vào chat ngay!
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Lời chào mở đầu ({text.length}/300)</label>
            <textarea
              className="textarea"
              maxLength={300}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="VD: Chào bạn, thấy bạn cũng mê cà phê muối và chụp ảnh film giống mình nè!"
            />
          </div>
          <button type="submit" className="btn btn-gradient btn-full">
            <Send size={16} />
            <span>Gửi Thích &amp; lời chào</span>
          </button>
        </form>
      </div>
    </div>
  );
}
