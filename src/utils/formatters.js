/* ==========================================================================
   Utility Formatters, Match Scoring & Image Compression
   ========================================================================== */
import { SUPPORTED_SCHOOLS } from './constants';
import { parseGameMessage } from './icebreakers';

export function calcAge(birthYear) {
  if (!birthYear) return '';
  return new Date().getFullYear() - Number(birthYear);
}

export function initialsOf(name) {
  const s = (name || 'SV').trim();
  const parts = s.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return s.slice(0, 2).toUpperCase();
}

export function usernameOf(profile) {
  if (profile?.username) return profile.username;
  const raw = (profile?.display_name || profile?.email?.split('@')[0] || 'student')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');
  return raw || 'student';
}

export function avatarGradient(seed) {
  const gradients = [
    'linear-gradient(135deg, #6c47ff, #a855f7)',
    'linear-gradient(135deg, #ec4899, #f43f5e)',
    'linear-gradient(135deg, #8b5cf6, #ec4899)',
    'linear-gradient(135deg, #06b6d4, #6366f1)',
    'linear-gradient(135deg, #f59e0b, #ef4444)',
    'linear-gradient(135deg, #10b981, #0ea5e9)',
  ];
  let h = 0;
  const str = String(seed || 'vibe');
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return gradients[h % gradients.length];
}

export function getSchoolByDomain(domain, schools = SUPPORTED_SCHOOLS) {
  return (
    schools.find((s) => s.domain === domain) ||
    SUPPORTED_SCHOOLS.find((s) => s.domain === domain) ||
    null
  );
}

export function getSchoolName(domain, schools = SUPPORTED_SCHOOLS) {
  const found = getSchoolByDomain(domain, schools);
  return found ? found.name : 'Sinh viên Miền Trung';
}

export function getProfilePhotos(profile) {
  const arr = Array.isArray(profile?.photos) ? profile.photos.filter(Boolean) : [];
  if (arr.length) return arr.slice(0, 4);
  if (profile?.avatar_url) return [profile.avatar_url];
  return [];
}

export function formatTimeShort(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin}p`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}g`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}n`;
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

export function formatPresence(iso) {
  if (!iso) return { text: '', online: false };
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 5) return { text: 'Đang hoạt động', online: true };
  if (diffMin < 60) return { text: `Hoạt động ${diffMin}p trước`, online: false };
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return { text: `Hoạt động ${diffHr}g trước`, online: false };
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return { text: `Hoạt động ${diffDay} ngày trước`, online: false };
  return { text: '', online: false };
}

export function formatMessagePreview(text) {
  const s = String(text || '');
  if (s.startsWith('[STICKER:')) return '🎨 Sticker';
  if (s.startsWith('[GIFCARD:') || s.startsWith('[GIF:')) return '✨ GIF';
  const game = parseGameMessage(s);
  if (game) {
    if (game.type === 'truth') return '✨ Thật: ' + game.item.text;
    if (game.type === 'dare') return '🔥 Thách: ' + game.item.text;
    return `⚖️ Chọn 1 trong 2: ${game.item.a} hay ${game.item.b}`;
  }
  return s;
}

export function isSafeUrl(url) {
  return /^https:\/\/[^\s"'<>]+$/i.test(url || '');
}

export function computeMatchScore(me, target) {
  if (!me || !target) return 86;
  let score = 68;
  if (me.city && target.city && me.city === target.city) score += 12;
  if (me.school_domain && target.school_domain && me.school_domain === target.school_domain) {
    score += 5;
  }
  const myInts = new Set(Array.isArray(me.interests) ? me.interests : []);
  const targetInts = Array.isArray(target.interests) ? target.interests : [];
  const shared = targetInts.filter((x) => myInts.has(x)).length;
  score += Math.min(13, shared * 5);
  // Stable deterministic bonus per pair
  let hash = 0;
  const key = `${me.id || ''}-${target.id || ''}`;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  score += hash % 5;
  return Math.min(99, Math.max(72, score));
}

export function estimateDistanceKm(me, target) {
  if (typeof target?.distance_km === 'number') return target.distance_km;
  let hash = 0;
  const key = String(target?.id || target?.display_name || '1');
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  if (me?.city && target?.city && me.city !== target.city) {
    return Number((78 + (hash % 24) + ((hash % 9) / 10)).toFixed(1));
  }
  return Number((1.2 + (hash % 14) + ((hash % 9) / 10)).toFixed(1));
}

export function compressImage(file, maxDim = 960, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error('Không nén được ảnh.'));
          const compressed = new File([blob], 'photo.jpg', { type: 'image/jpeg' });
          resolve({ file: compressed, dataUrl: canvas.toDataURL('image/jpeg', quality) });
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không đọc được file ảnh.'));
    };
    img.src = objectUrl;
  });
}
