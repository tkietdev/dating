/* ==========================================================================
   Shared Constants — Schools, Interests, Categories, Rich Media Presets
   ========================================================================== */

/* global __APP_SUPABASE_URL__, __APP_SUPABASE_ANON_KEY__ */
export const SUPABASE_URL =
  (typeof __APP_SUPABASE_URL__ !== 'undefined' && __APP_SUPABASE_URL__) ||
  import.meta.env.VITE_SUPABASE_URL ||
  'https://mqgpuoelfzcipzchthdj.supabase.co';
export const SUPABASE_ANON_KEY =
  (typeof __APP_SUPABASE_ANON_KEY__ !== 'undefined' && __APP_SUPABASE_ANON_KEY__) ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_6YsNvZeIw9vKLxbkzgSdlQ_BYUfPB8O';

export const SUPPORTED_SCHOOLS = [
  { domain: 'husc.edu.vn', name: 'ĐH Khoa học, ĐH Huế', city: 'Huế' },
  { domain: 'huflis.edu.vn', name: 'ĐH Ngoại ngữ, ĐH Huế', city: 'Huế' },
  { domain: 'hce.edu.vn', name: 'ĐH Kinh tế, ĐH Huế', city: 'Huế' },
  { domain: 'huemed-univ.edu.vn', name: 'ĐH Y - Dược, ĐH Huế', city: 'Huế' },
  { domain: 'hueuni.edu.vn', name: 'Đại học Huế', city: 'Huế' },
  { domain: 'dhsphue.edu.vn', name: 'ĐH Sư phạm, ĐH Huế', city: 'Huế' },
  { domain: 'huaf.edu.vn', name: 'ĐH Nông Lâm, ĐH Huế', city: 'Huế' },
  { domain: 'hul.edu.vn', name: 'ĐH Luật, ĐH Huế', city: 'Huế' },
  { domain: 'hueart.edu.vn', name: 'ĐH Nghệ thuật, ĐH Huế', city: 'Huế' },
  { domain: 'phuxuan.edu.vn', name: 'ĐH Phú Xuân', city: 'Huế' },
  { domain: 'sv1.dut.udn.vn', name: 'ĐH Bách khoa, ĐH Đà Nẵng', city: 'Đà Nẵng' },
  { domain: 'dut.udn.vn', name: 'ĐH Bách khoa, ĐH Đà Nẵng (dut)', city: 'Đà Nẵng' },
  { domain: 'vku.udn.vn', name: 'ĐH CNTT&TT Việt - Hàn (VKU)', city: 'Đà Nẵng' },
  { domain: 'sv.ufl.udn.vn', name: 'ĐH Ngoại ngữ, ĐH Đà Nẵng', city: 'Đà Nẵng' },
  { domain: 'ufl.udn.vn', name: 'ĐH Ngoại ngữ, ĐH Đà Nẵng (ufl)', city: 'Đà Nẵng' },
  { domain: 'ued.udn.vn', name: 'ĐH Sư phạm, ĐH Đà Nẵng', city: 'Đà Nẵng' },
  { domain: 'sv.ute.udn.vn', name: 'ĐH Sư phạm Kỹ thuật, ĐH Đà Nẵng', city: 'Đà Nẵng' },
  { domain: 'due.udn.vn', name: 'ĐH Kinh tế, ĐH Đà Nẵng', city: 'Đà Nẵng' },
  { domain: 'duytan.edu.vn', name: 'ĐH Duy Tân', city: 'Đà Nẵng' },
  { domain: 'dtu.edu.vn', name: 'ĐH Duy Tân (SV)', city: 'Đà Nẵng' },
  { domain: 'dau.edu.vn', name: 'ĐH Kiến trúc Đà Nẵng', city: 'Đà Nẵng' },
  { domain: 'donga.edu.vn', name: 'ĐH Đông Á', city: 'Đà Nẵng' },
  { domain: 'fpt.edu.vn', name: 'ĐH FPT (Cơ sở Đà Nẵng)', city: 'Đà Nẵng' },
  { domain: 'greenwich.edu.vn', name: 'Greenwich Việt Nam (Đà Nẵng)', city: 'Đà Nẵng' },
];

export const INTERESTS_LIST = [
  'Cà phê',
  'Chụp ảnh',
  'Âm nhạc',
  'Thể thao',
  'Đọc sách',
  'Du lịch',
  'Game',
  'Nấu ăn',
  'Tình nguyện',
  'Xem phim',
  'Code',
  'Mỹ thuật',
  'Chạy bộ',
  'Cầu lông',
  'Bóng đá',
  'Phượt',
  'Podcast',
  'Mèo & Chó',
];

export const INTEREST_EMOJIS = {
  'Cà phê': '☕',
  'Chụp ảnh': '📷',
  'Âm nhạc': '🎵',
  'Thể thao': '🏋️',
  'Đọc sách': '📖',
  'Du lịch': '✈️',
  Game: '🎮',
  'Nấu ăn': '🍳',
  'Tình nguyện': '🤝',
  'Xem phim': '🎬',
  Code: '💻',
  'Mỹ thuật': '🎨',
  'Chạy bộ': '🏃',
  'Cầu lông': '🏸',
  'Bóng đá': '⚽',
  Phượt: '🛵',
  Podcast: '🎙️',
  'Mèo & Chó': '🐾',
};

export const REPORT_CATEGORIES = {
  anh_khong_phu_hop: 'Ảnh không phù hợp',
  quay_roi: 'Quấy rối / thiếu tôn trọng',
  gia_mao: 'Giả mạo sinh viên',
  lua_dao: 'Lừa đảo / quảng cáo',
  khac: 'Lý do khác',
};

export const FEEDBACK_CATEGORIES = {
  tinh_nang: '✨ Đề xuất tính năng',
  giao_dien: '🎨 Góp ý giao diện',
  loi_bug: '🐞 Báo lỗi / Bug',
  khac: '💬 Góp ý khác',
};

export const FEEDBACK_STATUS = {
  pending: { label: 'Chờ xem', tone: 'warn' },
  planned: { label: 'Sắp làm', tone: 'primary' },
  done: { label: 'Đã làm', tone: 'ok' },
  dismissed: { label: 'Đã đóng', tone: 'danger' },
};

export const GENDER_LABELS = {
  nam: 'Nam',
  nu: 'Nữ',
  khac: 'Khác',
  tat_ca: 'Tất cả',
};

export const EMOJI_LIST = [
  '😀', '😂', '🥰', '😍', '😘', '😊', '😉', '😎', '🥺', '😭', '😅', '🤔',
  '🤣', '😇', '🤩', '😋', '🤤', '🤗', '🤭', '😴', '🙄', '😡', '😱', '🤝',
  '❤️', '💜', '💖', '💘', '🔥', '✨', '🎉', '💯', '👍', '👌', '🙏', '👋',
  '☕', '🧋', '🍜', '🍻', '🎵', '📸', '💻', '🎓', '🌸', '🌈', '🐱', '🐶',
];

export const STICKERS = [
  { id: 'hi', emoji: '👋', label: 'Chào bạn!' },
  { id: 'heart', emoji: '💜', label: 'Thả tim' },
  { id: 'cafe', emoji: '☕', label: 'Đi cà phê?' },
  { id: 'shy', emoji: '🙈', label: 'Ngại quá đi' },
  { id: 'laugh', emoji: '🤣', label: 'Cười xỉu' },
  { id: 'cry', emoji: '🥺', label: 'Thương nha' },
  { id: 'clap', emoji: '🎉', label: 'Quá đỉnh!' },
  { id: 'night', emoji: '🌙', label: 'Ngủ ngon' },
  { id: 'food', emoji: '🧋', label: 'Trà sữa hem?' },
];

export const GIF_CARDS = [
  { id: 'yay', emoji: '🥳', title: 'CHỐT ĐƠN!', bg: 'linear-gradient(135deg,#6c47ff,#ec4899)' },
  { id: 'love', emoji: '💘', title: 'YÊU RỒI ĐÓ', bg: 'linear-gradient(135deg,#e11d5c,#fb7185)' },
  { id: 'wow', emoji: '🤩', title: 'XỊN QUÁ TRỜI', bg: 'linear-gradient(135deg,#8b5cf6,#ec4899)' },
  { id: 'wait', emoji: '👀', title: 'HÓNG BIẾN', bg: 'linear-gradient(135deg,#0ea5e9,#6366f1)' },
  { id: 'ok', emoji: '😎', title: 'OK LUÔN BẠN', bg: 'linear-gradient(135deg,#10b981,#06b6d4)' },
  { id: 'sad', emoji: '😭', title: 'BUỒN XỈU', bg: 'linear-gradient(135deg,#64748b,#334155)' },
];
