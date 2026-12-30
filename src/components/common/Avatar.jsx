/* ==========================================================================
   Common Avatar Component (with Story Ring & Online Dot support)
   ========================================================================== */
import React, { useState } from 'react';
import { avatarGradient, initialsOf } from '../../utils/formatters';

export default function Avatar({
  profile,
  size = 44,
  ring = false,
  seen = false,
  online = false,
  onClick,
  style = {},
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = !imgFailed ? profile?.avatar_url || profile?.photos?.[0] : null;
  const label = profile?.display_name || profile?.email || 'SV';

  const core = (
    <div
      className="avatar"
      onClick={onClick}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(12, Math.round(size * 0.34)),
        background: src ? 'var(--bg-subtle)' : avatarGradient(profile?.id || label),
        cursor: onClick ? 'pointer' : undefined,
        ...style,
      }}
    >
      {src ? (
        <img
          src={src}
          alt={label}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : (
        initialsOf(label)
      )}
      {online && <span className="online-dot" title="Đang hoạt động" />}
    </div>
  );

  if (!ring) return core;

  return (
    <span className={`avatar-ring ${seen ? 'seen' : ''}`} onClick={onClick}>
      <span className="avatar-ring-inner">{core}</span>
    </span>
  );
}
