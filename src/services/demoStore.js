/* ==========================================================================
   Local Demo Database (localStorage-backed)
   Provides rich realistic student profiles, stories, Instagram-style posts,
   dating swipes/matches, chat, global lobby, feedback, and admin data.
   ========================================================================== */
import { SUPPORTED_SCHOOLS } from '../utils/constants';

export const DEMO_KEY = 'vibedate_demo_v3';

const NOW = Date.now();
const MIN = 60_000;
const HR = 3_600_000;
const DAY = 86_400_000;

export const DEFAULT_DEMO_USERS = [
  {
    id: 'demo-1',
    email: 'linh.nguyen@gmail.com',
    username: 'thaolinh.hue',
    school_domain: 'huflis.edu.vn',
    display_name: 'Thảo Linh',
    birth_year: 2005,
    gender: 'nu',
    seeking: 'tat_ca',
    city: 'Huế',
    major: 'Ngôn ngữ Anh',
    year_of_study: 3,
    height_cm: 163,
    distance_km: 2.4,
    verified: true,
    bio: 'Thích đi cà phê ngắm sông Hương chiều hoàng hôn, chụp ảnh film và tìm bạn cùng học IELTS ☕🎞️',
    interests: ['Cà phê', 'Chụp ảnh', 'Âm nhạc', 'Du lịch', 'Đọc sách'],
    avatar_url:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
    ],
    age_ok: true,
    onboarded: true,
    approved: true,
    locked: false,
    last_seen: new Date(NOW - 2 * MIN).toISOString(),
    created_at: new Date(NOW - 12 * DAY).toISOString(),
  },
  {
    id: 'demo-2',
    email: 'minh.tran@gmail.com',
    username: 'quocminh.dev',
    school_domain: 'vku.udn.vn',
    display_name: 'Quốc Minh',
    birth_year: 2004,
    gender: 'nam',
    seeking: 'tat_ca',
    city: 'Đà Nẵng',
    major: 'Công nghệ thông tin',
    year_of_study: 4,
    height_cm: 176,
    distance_km: 4.1,
    verified: true,
    bio: 'Code ban ngày, chạy bộ biển Mỹ Khê buổi tối. Rất vui nếu hợp gu cà phê muối và nhạc indie 🎧🏃',
    interests: ['Code', 'Chạy bộ', 'Cà phê', 'Game', 'Âm nhạc'],
    avatar_url:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    ],
    age_ok: true,
    onboarded: true,
    approved: true,
    locked: false,
    last_seen: new Date(NOW - 1 * MIN).toISOString(),
    created_at: new Date(NOW - 9 * DAY).toISOString(),
  },
  {
    id: 'demo-3',
    email: 'vy.le@gmail.com',
    username: 'khanhvy.matcha',
    school_domain: 'sv.ufl.udn.vn',
    display_name: 'Khánh Vy',
    birth_year: 2006,
    gender: 'nu',
    seeking: 'tat_ca',
    city: 'Đà Nẵng',
    major: 'Ngôn ngữ Nhật',
    year_of_study: 2,
    height_cm: 160,
    distance_km: 3.2,
    verified: true,
    bio: 'Mê matcha, mèo và các buổi workshop làm gốm cuối tuần ở Đà Nẵng. Tìm người cùng đi ăn ngon 🍵🐱',
    interests: ['Mèo & Chó', 'Xem phim', 'Mỹ thuật', 'Nấu ăn', 'Cà phê'],
    avatar_url:
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
    ],
    age_ok: true,
    onboarded: true,
    approved: true,
    locked: false,
    last_seen: new Date(NOW - 12 * MIN).toISOString(),
    created_at: new Date(NOW - 6 * DAY).toISOString(),
  },
  {
    id: 'demo-4',
    email: 'huy.pham@gmail.com',
    username: 'giahuy.dut',
    school_domain: 'sv1.dut.udn.vn',
    display_name: 'Gia Huy',
    birth_year: 2004,
    gender: 'nam',
    seeking: 'tat_ca',
    city: 'Đà Nẵng',
    major: 'Kỹ thuật phần mềm',
    year_of_study: 4,
    height_cm: 178,
    distance_km: 6.8,
    verified: true,
    bio: 'Cuối tuần hay phượt đèo Hải Vân ngắm bình minh. Tìm một người bạn cùng khám phá quán ăn ngon 🛵🌅',
    interests: ['Phượt', 'Bóng đá', 'Chụp ảnh', 'Nấu ăn', 'Du lịch'],
    avatar_url:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80',
    ],
    age_ok: true,
    onboarded: true,
    approved: true,
    locked: false,
    last_seen: new Date(NOW - 45 * MIN).toISOString(),
    created_at: new Date(NOW - 4 * DAY).toISOString(),
  },
  {
    id: 'demo-5',
    email: 'an.hoang@gmail.com',
    username: 'binhan.husc',
    school_domain: 'husc.edu.vn',
    display_name: 'Bình An',
    birth_year: 2005,
    gender: 'nu',
    seeking: 'tat_ca',
    city: 'Huế',
    major: 'Khoa học dữ liệu',
    year_of_study: 3,
    height_cm: 165,
    distance_km: 5.5,
    verified: true,
    bio: 'Hướng nội nhưng nói nhiều với người hợp tần số. Thích đọc sách ở thư viện và đánh cầu lông cuối ngày 🏸📖',
    interests: ['Đọc sách', 'Podcast', 'Cầu lông', 'Cà phê', 'Xem phim'],
    avatar_url:
      'https://images.unsplash.com/photo-1514315384763-ba401779410f?auto=format&fit=crop&w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1514315384763-ba401779410f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=800&q=80',
    ],
    age_ok: true,
    onboarded: true,
    approved: true,
    locked: false,
    last_seen: new Date(NOW - 3 * MIN).toISOString(),
    created_at: new Date(NOW - 2 * DAY).toISOString(),
  },
  {
    id: 'demo-6',
    email: 'khoa.vo@gmail.com',
    username: 'dangkhoa.fpt',
    school_domain: 'fpt.edu.vn',
    display_name: 'Đăng Khoa',
    birth_year: 2005,
    gender: 'nam',
    seeking: 'tat_ca',
    city: 'Đà Nẵng',
    major: 'Thiết kế đồ họa',
    year_of_study: 3,
    height_cm: 175,
    distance_km: 8.2,
    verified: true,
    bio: 'Thích chụp street photography, thiết kế poster và đi acoustic cuối tuần ở Đà Nẵng 🎸📸',
    interests: ['Mỹ thuật', 'Chụp ảnh', 'Âm nhạc', 'Cà phê', 'Du lịch'],
    avatar_url:
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80',
    ],
    age_ok: true,
    onboarded: true,
    approved: true,
    locked: false,
    last_seen: new Date(NOW - 25 * MIN).toISOString(),
    created_at: new Date(NOW - 3 * DAY).toISOString(),
  },
  {
    id: 'demo-7',
    email: 'nhi.do@gmail.com',
    username: 'yennhi.due',
    school_domain: 'due.udn.vn',
    display_name: 'Yến Nhi',
    birth_year: 2006,
    gender: 'nu',
    seeking: 'tat_ca',
    city: 'Đà Nẵng',
    major: 'Marketing',
    year_of_study: 2,
    height_cm: 164,
    distance_km: 1.9,
    verified: true,
    bio: 'Năng lượng tích cực 100%, mê du lịch biển và chạy bộ sáng sớm. Ai rủ đi cà phê là đi liền ✨🌊',
    interests: ['Du lịch', 'Chạy bộ', 'Chụp ảnh', 'Cà phê', 'Tình nguyện'],
    avatar_url:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
    ],
    age_ok: true,
    onboarded: true,
    approved: true,
    locked: false,
    last_seen: new Date(NOW - 4 * MIN).toISOString(),
    created_at: new Date(NOW - 1 * DAY).toISOString(),
  },
];

const DEFAULT_STORIES = [
  {
    id: 'story-1',
    user_id: 'demo-1',
    media_url:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
    caption: 'Cà phê muối chiều mưa Huế siêu chill ☕💜',
    created_at: new Date(NOW - 40 * MIN).toISOString(),
    seen: false,
  },
  {
    id: 'story-2',
    user_id: 'demo-3',
    media_url:
      'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80',
    caption: 'Matcha latte hôm nay ngon xỉu luôn 🍵',
    created_at: new Date(NOW - 2 * HR).toISOString(),
    seen: false,
  },
  {
    id: 'story-3',
    user_id: 'demo-2',
    media_url:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    caption: 'Chạy 5km biển Mỹ Khê sáng nay 🌊🏃',
    created_at: new Date(NOW - 3 * HR).toISOString(),
    seen: false,
  },
  {
    id: 'story-4',
    user_id: 'demo-5',
    media_url:
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80',
    caption: 'Góc học bài yên tĩnh nhất Đại học Huế 📖✨',
    created_at: new Date(NOW - 5 * HR).toISOString(),
    seen: false,
  },
  {
    id: 'story-5',
    user_id: 'demo-7',
    media_url:
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80',
    caption: 'Ai đi săn hoàng hôn bán đảo Sơn Trà không? 🌅',
    created_at: new Date(NOW - 6 * HR).toISOString(),
    seen: false,
  },
];

const DEFAULT_POSTS = [
  {
    id: 'post-1',
    user_id: 'demo-1',
    media_type: 'image',
    media_url:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
    caption:
      'Hoàng hôn bên sông Hương + một ly cà phê muối. Ai ở Huế rảnh cuối tuần đi chụp ảnh film chung không? 🎞️✨',
    location: 'Cầu Trường Tiền, Huế',
    vibe: '☕ Tìm bạn cà phê',
    tags: ['#HueCafe', '#FilmPhotography', '#HUFLIS'],
    likes: ['demo-2', 'demo-3', 'demo-5', 'demo-7'],
    saved_by: ['demo-2'],
    comments: [
      {
        id: 'c-1',
        user_id: 'demo-5',
        content: 'Quán nào view xịn vậy Linh ơi, cho mình xin địa chỉ với 😍',
        created_at: new Date(NOW - 38 * MIN).toISOString(),
      },
      {
        id: 'c-2',
        user_id: 'demo-2',
        content: 'Cuối tuần mình chạy ra Huế làm kèo chụp film nha!',
        created_at: new Date(NOW - 18 * MIN).toISOString(),
      },
    ],
    created_at: new Date(NOW - 2 * HR).toISOString(),
  },
  {
    id: 'post-2',
    user_id: 'demo-7',
    media_type: 'image',
    media_url:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    caption:
      'Nạp vitamin biển ở Mỹ Khê trước tuần thi giữa kỳ 🌊💙 Có team nào hay chạy bộ sáng sớm ở Đà Nẵng cho mình nhập hội với!',
    location: 'Biển Mỹ Khê, Đà Nẵng',
    vibe: '🏃 Team chạy bộ',
    tags: ['#DaNang', '#MyKhe', '#DUE'],
    likes: ['demo-1', 'demo-4', 'demo-6'],
    saved_by: [],
    comments: [
      {
        id: 'c-3',
        user_id: 'demo-4',
        content: 'Tụi mình hay chạy 5h30 sáng đoạn công viên Biển Đông nè!',
        created_at: new Date(NOW - 2 * HR).toISOString(),
      },
    ],
    created_at: new Date(NOW - 5 * HR).toISOString(),
  },
  {
    id: 'post-3',
    user_id: 'demo-3',
    media_type: 'image',
    media_url:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=80',
    caption:
      'Boss nhà mình hôm nay có tâm trạng làm mẫu ảnh 🐱✨ Ai yêu mèo tự động cộng 100 điểm tương hợp nha!',
    location: 'Hải Châu, Đà Nẵng',
    vibe: '🐾 Hội yêu mèo',
    tags: ['#CatLover', '#UFL', '#DaNang'],
    likes: ['demo-1', 'demo-2', 'demo-5', 'demo-6', 'demo-7'],
    saved_by: ['demo-1'],
    comments: [
      {
        id: 'c-4',
        user_id: 'demo-6',
        content: 'Nhìn cưng quá trời, cho mình cộng 100 điểm luôn nha 😂',
        created_at: new Date(NOW - 4 * HR).toISOString(),
      },
    ],
    created_at: new Date(NOW - 9 * HR).toISOString(),
  },
  {
    id: 'post-4',
    user_id: 'demo-2',
    media_type: 'image',
    media_url:
      'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80',
    caption:
      'Deadline chạy tới nơi nhưng vẫn phải có ly cold brew bên cạnh 💻☕ Anh em IT Đà Nẵng tối nay có ai thức code cùng không?',
    location: 'VKU Campus, Đà Nẵng',
    vibe: '💻 Study & Chill',
    tags: ['#VKU', '#ITStudent', '#CoffeeTime'],
    likes: ['demo-4', 'demo-5'],
    saved_by: [],
    comments: [],
    created_at: new Date(NOW - 16 * HR).toISOString(),
  },
];

export function createInitialDemoDB() {
  return {
    currentUserId: null,
    schools: structuredClone(SUPPORTED_SCHOOLS),
    profiles: structuredClone(DEFAULT_DEMO_USERS),
    stories: structuredClone(DEFAULT_STORIES),
    posts: structuredClone(DEFAULT_POSTS),
    swipes: [
      {
        swiper_id: 'demo-1',
        target_id: 'me',
        liked: true,
        super_like: false,
        intro_message: 'Chào bạn, thấy gu cà phê của bạn hợp mình quá nè ☕',
        created_at: new Date(NOW - 3 * HR).toISOString(),
      },
      {
        swiper_id: 'demo-3',
        target_id: 'me',
        liked: true,
        super_like: true,
        intro_message: 'Hi! Cuối tuần đi workshop gốm ở Đà Nẵng không? ✨',
        created_at: new Date(NOW - 1 * HR).toISOString(),
      },
      {
        swiper_id: 'demo-7',
        target_id: 'me',
        liked: true,
        super_like: false,
        intro_message: null,
        created_at: new Date(NOW - 20 * MIN).toISOString(),
      },
    ],
    matches: [],
    messages: [],
    globalMessages: [
      {
        id: 1,
        sender_id: 'demo-1',
        content: 'Chào cả nhà! Có ai ở Huế cuối tuần đi cà phê sông Hương không? ☕',
        created_at: new Date(NOW - 2 * HR).toISOString(),
        display_name: 'Thảo Linh',
        avatar_url: DEFAULT_DEMO_USERS[0].avatar_url,
        school_name: 'ĐH Ngoại ngữ, ĐH Huế',
        city: 'Huế',
      },
      {
        id: 2,
        sender_id: 'demo-2',
        content: 'Xin chào từ VKU Đà Nẵng nha! Chúc mọi người kết nối vui vẻ 🎉',
        created_at: new Date(NOW - 1 * HR).toISOString(),
        display_name: 'Quốc Minh',
        avatar_url: DEFAULT_DEMO_USERS[1].avatar_url,
        school_name: 'ĐH CNTT&TT Việt - Hàn (VKU)',
        city: 'Đà Nẵng',
      },
      {
        id: 3,
        sender_id: 'demo-7',
        content: 'Giao diện mới xịn quá trời luôn mọi người ơi 💜✨',
        created_at: new Date(NOW - 15 * MIN).toISOString(),
        display_name: 'Yến Nhi',
        avatar_url: DEFAULT_DEMO_USERS[6].avatar_url,
        school_name: 'ĐH Kinh tế, ĐH Đà Nẵng',
        city: 'Đà Nẵng',
      },
    ],
    blocks: [],
    reports: [
      {
        id: 1,
        reporter: 'demo-2',
        reported_user_id: 'demo-4',
        reported_email: 'huy.pham@gmail.com',
        category: 'anh_khong_phu_hop',
        reason: 'Báo cáo mẫu: ảnh đại diện chưa rõ mặt sinh viên.',
        status: 'pending',
        admin_note: '',
        done: false,
        created_at: new Date(NOW - 5 * HR).toISOString(),
        resolved_at: null,
      },
    ],
    feedback: [
      {
        id: 1,
        user_id: 'demo-1',
        category: 'giao_dien',
        content: 'Thêm feed ảnh kiểu Instagram để xem hoạt động của các bạn trước khi quẹt thì tuyệt vời!',
        is_anonymous: false,
        status: 'done',
        admin_reply: 'Đã ra mắt giao diện Home Feed + Stories mới rồi nhé!',
        created_at: new Date(NOW - 2 * DAY).toISOString(),
      },
    ],
    nextMatchId: 1,
    nextMsgId: 1,
    nextReportId: 2,
  };
}

export function loadDemoDB() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.profiles)) {
        if (!Array.isArray(parsed.posts)) parsed.posts = structuredClone(DEFAULT_POSTS);
        if (!Array.isArray(parsed.stories)) parsed.stories = structuredClone(DEFAULT_STORIES);
        if (!Array.isArray(parsed.feedback)) parsed.feedback = [];
        return parsed;
      }
    }
  } catch {}
  const db = createInitialDemoDB();
  saveDemoDB(db);
  return db;
}

export function saveDemoDB(db) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(db));
  } catch {}
}
