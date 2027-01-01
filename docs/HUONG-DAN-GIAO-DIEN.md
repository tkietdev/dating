# Hướng dẫn Giao diện & Chạy Nhánh `giao-dien` (VibeDate v2.0)

Tài liệu dành cho team Frontend / Backend để kéo code, chạy thử, kiểm thử và chỉnh sửa bộ giao diện mới trên nhánh **`giao-dien`**.

---

## 1. Cách kéo code và chạy Local (Mất ~1 phút)

### Yêu cầu môi trường
- **Node.js** `>= 18` (khuyến nghị Node 20+ / 24)
- **npm** `>= 9`

### Bước 1: Kéo nhánh `giao-dien` & cài thư viện
```bash
git fetch origin
git checkout giao-dien
npm install
```

### Bước 2: Cấu hình chạy Backend thật trên Local *(tuỳ chọn)*
Nếu muốn chạy kèm Backend (`/api/*`) kết nối thẳng **Supabase thật**, copy file `.env.example` thành `.env.local` tại thư mục gốc và điền 2 biến Supabase:
```env
SUPABASE_URL=https://mqgpuoelfzcipzchthdj.supabase.co
SUPABASE_ANON_KEY=sb_publishable_6YsNvZeIw9vKLxbkzgSdlQ_BYUfPB8O
```
> File `.env.local` đã được ignore trong `.gitignore`, không bị push lên Git.

### Bước 3: Chạy dự án
```bash
npm run dev
```
*(Vite đã được gắn sẵn middleware chuyển tiếp mọi request `/api/*` sang `lib/supabase-api.js`, nên chỉ cần 1 lệnh `npm run dev` là chạy được cả FE + BE mà không cần `vercel dev`.)*

### Bước 4: Mở trình duyệt kiểm thử
| Mục đích | Đường dẫn | Ghi chú |
|---|---|---|
| **Xem nhanh giao diện (Chế độ Demo)** | `http://localhost:5173/?demo=1` | Bấm nút **"Trải nghiệm ngay"** để vào thẳng app có sẵn bài đăng, Story, Match, Lượt thích & Sảnh chung |
| **Chạy thật với Backend + Supabase** | `http://localhost:5173/` | Đăng nhập bằng Gmail OTP thật qua `/api/auth/*` |
| **Trang Quản trị (Demo)** | `http://localhost:5173/admin.html?demo=1` | Xem bảng điều khiển Admin với dữ liệu mẫu |
| **Trang Quản trị (Live)** | `http://localhost:5173/admin.html` | Yêu cầu tài khoản đã có quyền trong bảng `public.admins` |

### Mẹo test giao diện Mobile trên máy tính
1. Mở trang trên Chrome / Edge.
2. Nhấn **`F12`** → bấm **`Ctrl + Shift + M`** (Toggle Device Toolbar).
3. Chọn thiết bị **iPhone 14 Pro (390×844)** để xem bố cục mobile-first, header chọn khu vực và thanh điều hướng pill nổi màu tối ở đáy màn hình.

### Kiểm tra Test & Build Production
```bash
npm test       # Chạy 6 unit test cho API Auth & Proxy (tests/api-auth.test.js)
npm run build  # Build bản production ra thư mục dist/
```

---

## 2. Định hướng thiết kế UI/UX

- **Phong cách:** Kết hợp trải nghiệm mạng xã hội của **Instagram** (Bảng tin ảnh/video, Story 24h, Khám phá dạng lưới, Hồ sơ chia tab) với cơ chế hẹn hò của **Tinder** (Thẻ vuốt trái/phải/lên, Super Like, `% Match`, màn hình chúc mừng Match).
- **Bảng màu chủ đạo (Light & Dark Mode):**
  - Primary Accent: Electric Violet (`#6C47FF`) + Brand Gradient (`#6C47FF → #A855F7 → #F43F75`)
  - Super Like & Tích xác thực: Warm Gold (`#FACC15`)
  - Floating Bottom Nav Pill (Mobile): Charcoal Dark (`#181722`) với nút active hình tròn trắng
  - Typography: `Plus Jakarta Sans` (hỗ trợ dấu tiếng Việt sắc nét)
- **Responsive 3 mốc:**
  - **Mobile (`< 960px`):** Sticky Topbar chọn khu vực Huế/Đà Nẵng + Floating Dark Pill Nav dưới đáy.
  - **Desktop (`>= 960px`):** Sidebar điều hướng trái kiểu Instagram + không gian nội dung rộng + Chat chia 2 cột.
  - **Wide Desktop (`>= 1240px`):** Hiển thị thêm cột gợi ý bên phải (Gợi ý hợp tần số & Tương hợp gần đây).

---

## 3. Bản đồ File UI — Muốn sửa phần nào thì mở file đó

### Đổi màu sắc, font chữ, bo góc, bố cục chung
| Việc cần chỉnh | File cần mở |
|---|---|
| Màu Light/Dark mode, gradient, bo góc, bóng đổ | `src/styles/tokens.css` |
| Layout responsive (Sidebar, Topbar, Floating Pill Nav, animations) | `src/styles/global.css` |
| Style chi tiết cho từng card, nút, chat, modal | `src/styles/components.css` |
| Thanh điều hướng trái (Desktop), Topbar & Pill Nav (Mobile), Cột phải | `src/layouts/AppLayout.jsx` |
| Khung trang đăng nhập & hoàn thiện hồ sơ | `src/layouts/AuthLayout.jsx` |

### Sửa từng màn hình chức năng
| Màn hình | Page chính | Components / Modals liên quan |
|---|---|---|
| **Đăng nhập & OTP** | `src/pages/AuthPage.jsx` | `src/components/modals/PolicyModal.jsx` |
| **Tạo / Sửa hồ sơ (4 ảnh)** | `src/pages/OnboardingPage.jsx` | `src/components/common/Avatar.jsx` |
| **Home / Bảng tin** | `src/pages/HomePage.jsx` | `StoriesBar.jsx`, `PostCard.jsx`, `StoryViewerModal.jsx`, `CreatePostModal.jsx`, `CreateStoryModal.jsx`, `CommentsModal.jsx` (trong `src/components/feed/`) |
| **Explore / Khám phá** | `src/pages/ExplorePage.jsx` | `src/components/dating/ProfileDetailModal.jsx` |
| **Dating / Quẹt thẻ** | `src/pages/DiscoverPage.jsx` | `SwipeCard.jsx`, `ProfileDetailModal.jsx`, `MatchCelebrationModal.jsx`, `IntroLikeModal.jsx` (trong `src/components/dating/`) |
| **Chat / Tin nhắn & Sảnh chung** | `src/pages/ChatPage.jsx` | `MessageBubble.jsx`, `MediaPickerModal.jsx`, `ChatOptionsModal.jsx` (trong `src/components/chat/`) |
| **Profile / Hồ sơ & Cài đặt** | `src/pages/ProfilePage.jsx` | `SettingsModal.jsx`, `FeedbackModal.jsx`, `ReportModal.jsx`, `PolicyModal.jsx` (trong `src/components/modals/`) |
| **Trang Quản trị (Admin)** | `src/admin/AdminApp.jsx` | Entry tại `admin.html` & `src/admin/main.jsx` |

### Sửa dữ liệu, trạng thái & logic kết nối API
- `src/hooks/useAppStore.jsx`: State trung tâm toàn app (session, tab, filter, posts, stories, discover, matches, chat, modals).
- `src/services/api.js`: Tầng gọi dữ liệu thống nhất (tự phân biệt chế độ Live Supabase và Demo `localStorage`).
- `src/services/supabaseProxy.js`: Client gọi API `/api/*` cùng origin (giữ cookie `HttpOnly`).
- `src/services/demoStore.js`: Dữ liệu mẫu (hồ sơ, ảnh, bài đăng, story, tin nhắn sảnh chung) cho chế độ Demo.

---

## 4. Ghi chú quan trọng cho Backend & Deploy

1. **Backend cũ giữ nguyên 100%:** Toàn bộ `api/`, `lib/supabase-api.js`, `supabase/*.sql`, `vercel.json`, `tests/api-auth.test.js` không bị chỉnh sửa. Mọi tính năng cũ (OTP, hồ sơ, quẹt thẻ, match, tin nhắn riêng, Sảnh chung ẩn danh, báo cáo, góp ý, admin) vẫn gọi đúng bảng & RPC Supabase cũ.
2. **Deploy lên Vercel:**
   - Vercel tự nhận diện dự án **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
   - Toàn bộ file trong `api/` vẫn tự động chạy thành Vercel Serverless Functions như cũ.
   - Đảm bảo đã khai báo 2 biến môi trường `SUPABASE_URL` và `SUPABASE_ANON_KEY` trong Vercel Project Settings.
3. **Nâng cấp tiếp (nếu muốn lưu Feed & Stories lên Supabase thật):**
   - Hiện tại 2 tính năng mới là **Home Feed (`posts`, `comments`)** và **Stories 24h (`stories`)** đang lưu cục bộ ở `localStorage` để test UI mà không ảnh hưởng DB hiện có.
   - Khi chốt giao diện để chạy production thật cho Feed & Stories, cần:
     1. Tạo migration SQL thêm bảng `posts`, `post_likes`, `post_comments`, `stories` kèm RLS trong `supabase/`.
     2. Thêm tên bảng/RPC mới vào allowlist `TABLES` / `RPCS` trong `lib/supabase-api.js`.
     3. Cập nhật các hàm `apiGetFeed`, `apiCreatePost`, `apiTogglePostLike`, `apiAddPostComment`, `apiCreateStory` trong `src/services/api.js` để gọi `sb.from(...)` khi `!isDemoMode()`.
