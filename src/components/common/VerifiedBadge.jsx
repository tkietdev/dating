import React from 'react';
import { Check } from 'lucide-react';

export default function VerifiedBadge({ size = 18 }) {
  return (
    <span
      className="verified-dot"
      title="Sinh viên đã xác thực"
      style={{ width: size, height: size }}
    >
      <Check size={Math.round(size * 0.65)} strokeWidth={3} />
    </span>
  );
}
