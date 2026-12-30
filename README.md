# VibeDate — Giao lưu kết nối (Instagram × Tinder Edition)

Ứng dụng web hẹn hò & mạng xã hội khoảnh khắc dành cho sinh viên các trường đại học tại **Huế** và **Đà Nẵng**.

Phiên bản v2.0 đã được **thiết kế lại hoàn toàn UI/UX** theo phong cách kết hợp giữa **Instagram** (Bảng tin ảnh/video, Story 24h, Khám phá dạng lưới, Hồ sơ cá nhân có tab Bài viết/Album/Đã lưu) và **Tinder** (Thẻ vuốt trái/phải mượt mà, Like / Dislike / Super Like / Gửi lời chào / Match Celebration), đồng thời **refactor toàn bộ source code** sang kiến trúc React + Vite chuẩn mô-đun, giữ nguyên 100% tương thích với backend **Vercel Serverless Functions + Supabase**.

---

## ✨ Tính năng đã hoàn thành

### 1. Home / Bảng tin (`HomePage`)
- **Stories Bar** phía trên cùng: nút `Thêm tin` + vòng avatar gradient cho các Story 24h; hỗ trợ xem Story toàn màn hình có thanh tiến trình tự chạy, thả tim & trả lời trực tiếp vào hộp thư.
- **Bài đăng khoảnh khắc (Feed)**: hỗ trợ ảnh & video, gắn địa điểm, vibe, hashtag.
- **Tương tác đầy đủ**: double-tap ảnh để thả tim (hiệu ứng heart burst), bình luận trực tiếp, chia sẻ liên kết, lưu bài viết (`Bookmark`), tạo bài đăng mới (tải ảnh/video có tự động nén hoặc dán URL), xóa bài viết của mình.

### 2. Explore / Khám phá (`ExplorePage`)
- Lưới hồ sơ dạng Instagram hiện đại, hiển thị `% Match`, trạng thái online, khoảng cách ước tính, nút `Thích` & `Super Like` nhanh.
- **Bộ lọc nâng cao**: tìm kiếm từ khóa, lọc theo thành phố (Huế / Đà Nẵng), giới tính, khoảng tuổi, khoảng cách tối đa (km), trường đại học và sở thích.

### 3. Dating / Hẹn hò (`DiscoverPage`)
- Giao diện quẹt thẻ lấy cảm hứng từ Tinder & phong cách thiết kế tím-vàng hiện đại:
  - Vuốt cảm ứng/chuột trái (`Bỏ qua`), phải (`Thích`), lên (`Super Like`) kèm tem trực quan & animation.
  - Phím tắt bàn phím: `←` Bỏ qua, `→` Thích, `↑` Super Like.
  - Xem nhiều ảnh bằng cách chạm mép trái/phải thẻ.
  - Các nút thao tác: **Hoàn tác (`↺`)**, **Bỏ qua (`✕`)**, **Thích (`♥`)**, **Super Like (`★`)**, **Gửi lời chào kèm Thích (`💌`)**.
  - **Popup chi tiết hồ sơ (`ProfileDetailModal`)**: vòng `% Match`, giới thiệu, sở thích có biểu tượng, thông tin sinh viên (trường, ngành, năm học, chiều cao), nút nhắn tin nhanh và thanh hành động nổi tối màu.
  - **Màn hình chúc mừng Match** khi hai người cùng thích nhau.

### 4. Chat / Tin nhắn (`ChatPage`)
- Bố cục chia 2 cột trên Desktop và toàn màn hình mượt mà trên Mobile.
- Chuyển đổi nhanh giữa **Tin nhắn riêng tư (DM)** và **Sảnh chung (Global Lobby)**.
- **Đã thích bạn (Incoming Likes)**: xem lời chào mở đầu và bấm Bỏ qua / Thích lại để vào chat ngay.
- **Trò chuyện giàu tính năng**: trạng thái hoạt động online, trích dẫn trả lời tin nhắn (`Reply`) kèm cuộn tới tin gốc, chọn **Emoji / Sticker / GIF**, báo cáo, hủy tương hợp (`Unmatch`), chặn người dùng (`Block`).
- **Sảnh chung**: hỗ trợ chế độ **chat ẩn danh (`🎭 Ẩn danh`)**, xóa tin nhắn, xem hồ sơ sinh viên.

### 5. Profile / Hồ sơ (`ProfilePage`) & Cài đặt
- Header hồ sơ phong cách Instagram: Avatar có vòng Story, `@username`, tích xác thực, thống kê **Bài viết / Followers / Following**, thông tin hẹn hò & sở thích.
- 3 tab nội dung: **Bài viết**, **Album hẹn hò (tối đa 4 ảnh)**, **Đã lưu**.
- Cài đặt đầy đủ: giao diện Sáng / Tối / Tự động, bật thông báo trình duyệt, bật/tắt âm thanh thông báo, **Hộp góp ý**, **Báo cáo vi phạm**, **Quy định & Quyền riêng tư**, liên kết **Trang Quản trị**, Đăng xuất & Xóa tài khoản vĩnh viễn.

### 6. Xác thực & Trang Quản trị (`AuthPage`, `OnboardingPage`, `AdminApp`)
- Đăng nhập Gmail + OTP 6–8 số, danh sách 24 trường đại học Huế & Đà Nẵng, xác nhận 18+.
- Chế độ **Demo cục bộ tự động** khi chạy `npm run dev` (có nút "Trải nghiệm ngay" vào thẳng app để kiểm thử tức thì).
- **Trang Quản trị (`/admin.html`)**: thống kê tổng quan, thêm/xóa trường, duyệt/khóa người dùng, xử lý báo cáo vi phạm, phản hồi hộp góp ý.

---

## 🛠️ Công nghệ sử dụng

- **Frontend**: React 19, Vite 6, Lucide React (icons), CSS Variables Design System (Mobile-first, Light/Dark mode).
- **Backend API (giữ nguyên)**: Node.js Vercel Serverless Functions (`api/`, `lib/supabase-api.js`) dùng cookie `HttpOnly` bảo vệ JWT.
- **Database & Storage (chế độ Live)**: Supabase PostgreSQL, RLS Policies, RPC & Storage (`supabase/`).
- **Chế độ Local Demo**: Tự động phát hiện và dùng `localStorage` (`src/services/demoStore.js`) khi chạy máy chủ phát triển cục bộ không có Vercel Functions.

---

## 📂 Cấu trúc thư mục

Xem hướng dẫn chạy & chỉnh sửa giao diện tại **[docs/HUONG-DAN-GIAO-DIEN.md](docs/HUONG-DAN-GIAO-DIEN.md)** và chi tiết kiến trúc tại **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

```text
dateapp/
├── index.html                  # Entry ứng dụng chính (Vite)
├── admin.html                  # Entry trang quản trị (Vite)
├── package.json                # Dependencies & scripts (dev, build, preview, test)
├── vite.config.mjs             # Cấu hình Vite multi-page (index + admin)
├── public/                     # Tài nguyên tĩnh PWA (manifest.json, icons/icon.svg)
├── src/
│   ├── main.jsx & App.jsx      # Khởi tạo React & định tuyến các màn hình + modals
│   ├── styles/                 # Design System (tokens.css, global.css, components.css)
│   ├── layouts/                # AppLayout (responsive sidebar + pill nav), AuthLayout
│   ├── pages/                  # AuthPage, OnboardingPage, HomePage, ExplorePage, DiscoverPage, ChatPage, ProfilePage
│   ├── components/
│   │   ├── common/             # Avatar, VerifiedBadge, EmptyState, ToastStack
│   │   ├── feed/               # StoriesBar, PostCard, StoryViewerModal, CreatePostModal, CreateStoryModal, CommentsModal
│   │   ├── dating/             # SwipeCard, ProfileDetailModal, MatchCelebrationModal, IntroLikeModal
│   │   ├── chat/               # MessageBubble, MediaPickerModal, ChatOptionsModal
│   │   └── modals/             # SettingsModal, FeedbackModal, ReportModal, PolicyModal
│   ├── hooks/                  # useAppStore, useTheme, useToast
│   ├── services/               # api.js (unified live/demo), demoStore.js, supabaseProxy.js
│   ├── utils/                  # constants.js, formatters.js, sound.js
│   └── admin/                  # AdminApp.jsx & main.jsx (Trang quản trị)
├── api/                        # Vercel Serverless Functions (auth, supabase proxy, upload)
├── lib/                        # Logic backend dùng chung cho Vercel Functions
├── supabase/                   # Schema SQL & các bản nâng cấp DB
├── tests/                      # Unit tests cho API Auth & Proxy
├── docs/                       # Tài liệu kiến trúc (ARCHITECTURE.md) & hướng dẫn Supabase (HUONG-DAN.md)
└── legacy/                     # Bản HTML đơn ban đầu (lưu tham khảo)
```

---

## 🚀 Hướng dẫn cài đặt và chạy Local

### Yêu cầu môi trường
- **Node.js** `>= 18` (đã kiểm thử trên Node `v24.12.0`)
- **npm** `>= 9`

### Bước 1: Cài đặt dependencies
Tại thư mục gốc dự án:
```powershell
npm install
```

### Bước 2: Chạy môi trường phát triển Local (FE + BE cùng lúc)
```powershell
npm run dev
```
Sau đó mở trình duyệt tại:
- **Chế độ Live (kết nối Backend `/api/*` + Supabase thật):** `http://localhost:5173/` (tự đọc `SUPABASE_URL` và `SUPABASE_ANON_KEY` từ file `.env.local`, xem mẫu tại [.env.example](.env.example))
- **Chế độ Demo cục bộ (`localStorage`, có sẵn dữ liệu mẫu để xem giao diện ngay):** `http://localhost:5173/?demo=1`
- **Trang quản trị:** `http://localhost:5173/admin.html` (hoặc `http://localhost:5173/admin.html?demo=1` cho bản Demo)

### Bước 3: Chạy kiểm thử & Build production
```powershell
# Chạy unit test cho API Auth & Proxy
npm test

# Build bản production (xuất ra thư mục dist/)
npm run build

# Xem trước bản build production
npm run preview
```

### Chạy chế độ Live (Supabase + Vercel Functions)
Xem hướng dẫn cấu hình Supabase & biến môi trường `SUPABASE_URL`, `SUPABASE_ANON_KEY` tại **[docs/HUONG-DAN.md](docs/HUONG-DAN.md)**, sau đó chạy:
```powershell
vercel dev
```
