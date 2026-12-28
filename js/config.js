/* ==========================================================================
   Datting DUT — Shared Config & Helpers
   Lấy URL và khóa publishable/anon tại:
   Supabase > Project Settings > API Keys
   TUYỆT ĐỐI không dán khóa service_role/secret vào đây!
   ========================================================================== */
const SUPABASE_URL = 'https://mqgpuoelfzcipzchthdj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_6YsNvZeIw9vKLxbkzgSdlQ_BYUfPB8O';

const IS_DEMO_MODE =
  !SUPABASE_URL ||
  !SUPABASE_ANON_KEY ||
  SUPABASE_URL.includes('YOUR-PROJECT') ||
  SUPABASE_ANON_KEY.includes('YOUR-PUBLISHABLE-KEY');

const sb =
  !IS_DEMO_MODE && typeof supabase !== 'undefined'
    ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const $ = id => document.getElementById(id);

const INTERESTS_LIST = [
  'Cà phê', 'Chụp ảnh', 'Âm nhạc', 'Thể thao', 'Đọc sách', 'Du lịch',
  'Game', 'Nấu ăn', 'Tình nguyện', 'Xem phim', 'Code', 'Mỹ thuật',
  'Chạy bộ', 'Cầu lông', 'Bóng đá', 'Phượt', 'Podcast', 'Mèo & Chó'
];

const REPORT_CATEGORIES = {
  anh_khong_phu_hop: 'Ảnh không phù hợp',
  quay_roi: 'Quấy rối / thiếu tôn trọng',
  gia_mao: 'Giả mạo sinh viên',
  lua_dao: 'Lừa đảo / quảng cáo',
  khac: 'Lý do khác'
};

const GENDER_LABELS = {
  nam: 'Nam',
  nu: 'Nữ',
  khac: 'Khác',
  tat_ca: 'Tất cả'
};

function calcAge(birthYear) {
  if (!birthYear) return '';
  return new Date().getFullYear() - Number(birthYear);
}

function initialsOf(name) {
  const s = (name || 'SV').trim();
  const parts = s.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return s.slice(0, 2).toUpperCase();
}

function avatarGradient(seed) {
  const gradients = [
    'linear-gradient(135deg, #f43f5e, #fb7185)',
    'linear-gradient(135deg, #ec4899, #f472b6)',
    'linear-gradient(135deg, #e11d48, #fb923c)',
    'linear-gradient(135deg, #8b5cf6, #ec4899)',
    'linear-gradient(135deg, #06b6d4, #6366f1)',
    'linear-gradient(135deg, #f59e0b, #ef4444)',
    'linear-gradient(135deg, #10b981, #0ea5e9)'
  ];
  let h = 0;
  const str = String(seed || 'hhmt');
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return gradients[h % gradients.length];
}

function formatTimeShort(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diffMin = Math.floor((now - d) / 60000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin}p`;
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function escapeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
}

function toast(msg, type = 'info') {
  let box = document.getElementById('toast-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-box';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 250);
  }, 2800);
}

// Theme helper
(function initTheme() {
  try {
    const saved = localStorage.getItem('hhmt_theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    }
  } catch {}
})();

function setTheme(mode) {
  if (mode === 'auto') {
    delete document.documentElement.dataset.theme;
    try { localStorage.removeItem('hhmt_theme'); } catch {}
  } else {
    document.documentElement.dataset.theme = mode;
    try { localStorage.setItem('hhmt_theme', mode); } catch {}
  }
}

// ==========================================================================
// Demo Mode Store (chỉ kích hoạt khi chưa điền Supabase URL/Key trong config.js)
// Cho phép xem thử toàn bộ tính năng cục bộ bằng localStorage.
// ==========================================================================
const DEMO_KEY = 'hhmt_demo_v2';

const DEFAULT_DEMO_SCHOOLS = [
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
  { domain: 'greenwich.edu.vn', name: 'Greenwich Việt Nam (Đà Nẵng)', city: 'Đà Nẵng' }
];

const DEFAULT_DEMO_USERS = [
  {
    id: 'demo-1',
    email: 'linh.nguyen@huflis.edu.vn',
    school_domain: 'huflis.edu.vn',
    display_name: 'Thảo Linh',
    birth_year: 2005,
    gender: 'nu',
    seeking: 'tat_ca',
    city: 'Huế',
    major: 'Ngôn ngữ Anh',
    year_of_study: 3,
    bio: 'Thích đi cà phê ngắm sông Hương chiều hoàng hôn, chụp ảnh film và tìm bạn cùng học IELTS.',
    interests: ['Cà phê', 'Chụp ảnh', 'Âm nhạc', 'Du lịch'],
    avatar_url: null,
    age_ok: true,
    onboarded: true,
    locked: false,
    created_at: new Date(Date.now() - 86400000 * 12).toISOString()
  },
  {
    id: 'demo-2',
    email: 'minh.tran@vku.udn.vn',
    school_domain: 'vku.udn.vn',
    display_name: 'Quốc Minh',
    birth_year: 2004,
    gender: 'nam',
    seeking: 'tat_ca',
    city: 'Đà Nẵng',
    major: 'Công nghệ thông tin',
    year_of_study: 4,
    bio: 'Code ban ngày, chạy bộ biển Mỹ Khê buổi tối. Rất vui nếu hợp gu cà phê và nhạc indie.',
    interests: ['Code', 'Chạy bộ', 'Cà phê', 'Game'],
    avatar_url: null,
    age_ok: true,
    onboarded: true,
    locked: false,
    created_at: new Date(Date.now() - 86400000 * 9).toISOString()
  },
  {
    id: 'demo-3',
    email: 'vy.le@sv.ufl.udn.vn',
    school_domain: 'sv.ufl.udn.vn',
    display_name: 'Khánh Vy',
    birth_year: 2006,
    gender: 'nu',
    seeking: 'tat_ca',
    city: 'Đà Nẵng',
    major: 'Ngôn ngữ Nhật',
    year_of_study: 2,
    bio: 'Mê matcha, mèo và các buổi workshop làm gốm cuối tuần ở Đà Nẵng.',
    interests: ['Mèo & Chó', 'Xem phim', 'Mỹ thuật', 'Nấu ăn'],
    avatar_url: null,
    age_ok: true,
    onboarded: true,
    locked: false,
    created_at: new Date(Date.now() - 86400000 * 6).toISOString()
  },
  {
    id: 'demo-4',
    email: 'huy.pham@sv1.dut.udn.vn',
    school_domain: 'sv1.dut.udn.vn',
    display_name: 'Gia Huy',
    birth_year: 2004,
    gender: 'nam',
    seeking: 'tat_ca',
    city: 'Đà Nẵng',
    major: 'Kỹ thuật phần mềm',
    year_of_study: 4,
    bio: 'Cuối tuần hay phượt đèo Hải Vân. Tìm một người bạn cùng đi khám phá quán ăn ngon.',
    interests: ['Phượt', 'Bóng đá', 'Chụp ảnh', 'Nấu ăn'],
    avatar_url: null,
    age_ok: true,
    onboarded: true,
    locked: false,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString()
  },
  {
    id: 'demo-5',
    email: 'an.hoang@husc.edu.vn',
    school_domain: 'husc.edu.vn',
    display_name: 'Bình An',
    birth_year: 2005,
    gender: 'nu',
    seeking: 'tat_ca',
    city: 'Huế',
    major: 'Khoa học dữ liệu',
    year_of_study: 3,
    bio: 'Hướng nội nhưng nói nhiều với người hợp tần số. Thích đọc sách ở thư viện và nghe podcast.',
    interests: ['Đọc sách', 'Podcast', 'Cầu lông', 'Cà phê'],
    avatar_url: null,
    age_ok: true,
    onboarded: true,
    locked: false,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString()
  }
];

function loadDemoDB() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const db = {
    currentUserId: null,
    schools: structuredClone(DEFAULT_DEMO_SCHOOLS),
    profiles: structuredClone(DEFAULT_DEMO_USERS),
    swipes: [
      // Giả lập vài người đã thích sẵn để user thử cảm giác Match ngay
      { swiper_id: 'demo-1', target_id: 'me', liked: true },
      { swiper_id: 'demo-3', target_id: 'me', liked: true }
    ],
    matches: [],
    messages: [],
    blocks: [],
    reports: [
      {
        id: 1,
        reporter: 'demo-2',
        reported_user_id: 'demo-4',
        reported_email: 'huy.pham@sv1.dut.udn.vn',
        category: 'anh_khong_phu_hop',
        reason: 'Báo cáo mẫu: ảnh đại diện chưa rõ mặt sinh viên.',
        status: 'pending',
        admin_note: '',
        done: false,
        created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
        resolved_at: null
      }
    ],
    nextMatchId: 1,
    nextMsgId: 1,
    nextReportId: 2
  };
  saveDemoDB(db);
  return db;
}

function saveDemoDB(db) {
  try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); } catch {}
}
