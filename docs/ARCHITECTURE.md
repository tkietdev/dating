# Tài liệu Kiến trúc & Tổ chức Source Code — VibeDate v2.0

Tài liệu này mô tả chi tiết cách tổ chức thư mục, vai trò của từng module quan trọng, luồng dữ liệu và những thay đổi đã thực hiện trong quá trình nâng cấp giao diện & refactor toàn bộ dự án.

---

## 1. Tổng quan các thay đổi từ v1 → v2

| Hạng mục | Phiên bản cũ (v1) | Phiên bản mới (v2) |
|---|---|---|
| **Kiến trúc Frontend** | 2 file HTML lớn + 1 file `css/style.css` (1.670 dòng) + 1 file `js/app.js` (2.811 dòng) | React 19 + Vite 6, chia mô-đun rõ ràng theo `layouts`, `pages`, `components`, `hooks`, `services`, `utils`, `styles` |
| **Phong cách UI/UX** | Khung mobile đơn giản màu hồng-trắng | Thiết kế hiện đại kết hợp **Instagram** (Bảng tin, Story, Lưới khám phá, Profile tab) + **Tinder** (Thẻ vuốt 3D, Super Like, Match %) với bảng màu Electric Violet (`#6C47FF`) + Gold (`#FACC15`) + thanh điều hướng pill tối màu (`#181722`) |
| **Responsive** | Chỉ giới hạn cột 460px | **Mobile-first** có header chọn khu vực + floating dark pill nav; **Desktop** tự động chuyển thành sidebar trái kiểu Instagram + cột nội dung + thanh gợi ý bên phải + split-view Chat |
| **Tính năng mới** | Chỉ có Khám phá, Sảnh chung, Nhắn tin, Hồ sơ | Bổ sung đầy đủ: **Home Feed** (đăng ảnh/video, double-tap tim, bình luận, chia sẻ, lưu), **Stories 24h** (xem + đăng + trả lời nhanh), **Explore Grid** (lọc tuổi/giới tính/khoảng cách/trường/sở thích), **Super Like & Hoàn tác**, **% Match** |
| **Tính năng cũ** | Gmail OTP, Onboarding 4 ảnh, Sảnh chung ẩn danh, Emoji/Sticker/GIF, Trả lời tin nhắn, Hộp góp ý, Báo cáo, Admin | **Giữ nguyên và nâng cấp 100%**, không làm mất bất kỳ chức năng nào |

---

## 2. Chức năng từng thư mục & file quan trọng

### `src/styles/` — Hệ thống thiết kế (Design System)
- `tokens.css`: Định nghĩa toàn bộ CSS Variables cho chế độ Sáng/Tối (bảng màu brand, bề mặt, viền, bo góc, bóng đổ, typography `Plus Jakarta Sans`).
- `global.css`: Reset CSS, cấu trúc responsive `AppLayout` (mobile topbar, floating pill nav, desktop sidebar, right rail) và keyframes animation.
- `components.css`: Styles cho từng nhóm component (Story bar, Feed post card, Swipe card, Explore grid, Profile detail sheet, Chat split-view, Admin dashboard).

### `src/utils/` — Tiện ích dùng chung
- `constants.js`: Danh sách 24 trường đại học Huế & Đà Nẵng, danh sách sở thích kèm emoji, danh mục báo cáo/góp ý, bộ Emoji/Sticker/GIF.
- `formatters.js`: Tính tuổi, tạo avatar initials & gradient, tính điểm `% Match` (`computeMatchScore`), ước tính khoảng cách (`estimateDistanceKm`), định dạng thời gian/online (`formatPresence`), nén ảnh phía client (`compressImage`).
- `sound.js`: Phát âm thanh thông báo bằng Web Audio API & gửi Browser Notification.

### `src/services/` — Tầng dữ liệu & kết nối Backend
- `supabaseProxy.js`: Client gọi API cùng origin (`/api/supabase`, `/api/auth/*`, `/api/storage/upload`) giữ nguyên cơ chế bảo mật cookie `HttpOnly` của Vercel Functions.
- `demoStore.js`: Cơ sở dữ liệu Demo cục bộ phong phú (`localStorage`) gồm 7 hồ sơ sinh viên mẫu có ảnh, 5 Story, 4 bài đăng bảng tin, lượt thích đến, tin nhắn sảnh chung, báo cáo và góp ý.
- `api.js`: **Tầng API thống nhất**. Hàm `detectRuntimeMode()` tự động kiểm tra xem endpoint `/api/auth/user` có đang chạy hay không; nếu chạy `npm run dev` cục bộ không có Vercel Functions sẽ tự động chuyển sang chế độ Demo mượt mà, còn khi deploy Vercel hoặc chạy `vercel dev` sẽ chạy chế độ Live Supabase.

### `src/hooks/` — Quản lý trạng thái & Custom Hooks
- `useTheme.js`: Quản lý và lưu trạng thái Light / Dark / Auto vào `localStorage`.
- `useToast.jsx`: Context hiển thị thông báo nổi (Toast) toàn ứng dụng.
- `useAppStore.jsx`: Store trung tâm điều phối phiên đăng nhập, danh sách trường, bảng tin, story, hàng đợi quẹt thẻ, khám phá, danh sách tương hợp, sảnh chung, nhịp heartbeat trạng thái online và toàn bộ modal.

### `src/layouts/` — Khung bố cục
- `AuthLayout.jsx`: Bố cục căn giữa tối giản dành cho màn hình đăng nhập, nhập OTP và hoàn thiện hồ sơ.
- `AppLayout.jsx`: Khung ứng dụng chính responsive:
  - Dưới `960px`: Sticky header chọn khu vực + thanh điều hướng pill nổi tối màu ở đáy màn hình.
  - Từ `960px` trở lên: Sidebar điều hướng bên trái phong cách Instagram.
  - Từ `1240px` trở lên: Hiển thị thêm cột phải (gợi ý hợp tần số & tương hợp gần đây) tại Bảng tin và Hẹn hò.

### `src/components/` — Component tái sử dụng theo miền chức năng
- `common/`: `Avatar.jsx` (hỗ trợ vòng Story & chấm xanh online), `VerifiedBadge.jsx`, `EmptyState.jsx`, `ToastStack.jsx`.
- `feed/`: `StoriesBar.jsx`, `PostCard.jsx`, `StoryViewerModal.jsx`, `CreatePostModal.jsx`, `CreateStoryModal.jsx`, `CommentsModal.jsx`.
- `dating/`: `SwipeCard.jsx` (kéo thả cảm ứng/chuột + thanh tiến trình ảnh), `ProfileDetailModal.jsx` (sheet chi tiết hồ sơ kèm vòng `% Match` & thanh hành động nổi), `MatchCelebrationModal.jsx`, `IntroLikeModal.jsx`.
- `chat/`: `MessageBubble.jsx` (text/sticker/GIF/trích dẫn trả lời), `MediaPickerModal.jsx`, `ChatOptionsModal.jsx`.
- `modals/`: `SettingsModal.jsx`, `FeedbackModal.jsx`, `ReportModal.jsx`, `PolicyModal.jsx`.

### `src/pages/` & `src/admin/` — Các màn hình chính
- `AuthPage.jsx`: Đăng nhập Gmail OTP + tìm trường hỗ trợ + nút vào nhanh chế độ Demo.
- `OnboardingPage.jsx`: Tạo hoặc chỉnh sửa hồ sơ với album tối đa 4 ảnh & bộ chọn sở thích.
- `HomePage.jsx`: Bảng tin khoảnh khắc + Stories + lọc khu vực.
- `ExplorePage.jsx`: Khám phá dạng lưới + thanh tìm kiếm + bảng lọc nâng cao.
- `DiscoverPage.jsx`: Quẹt thẻ hẹn hò Tinder-style + phím tắt bàn phím + nút hành động.
- `ChatPage.jsx`: Nhắn tin riêng (DM) + Đã thích bạn + Tương hợp mới + Sảnh chung (có chế độ ẩn danh).
- `ProfilePage.jsx`: Hồ sơ cá nhân kiểu Instagram + 3 tab (Bài viết, Album, Đã lưu).
- `admin/AdminApp.jsx`: Trang quản trị đầy đủ (Thống kê, Trường học, Người dùng, Báo cáo, Góp ý).

---

## 3. Luồng hoạt động của ứng dụng

```text
[index.html] -> [src/main.jsx] -> [App.jsx]
                                      │
                   ┌──────────────────┼──────────────────┐
                   ▼                  ▼                  ▼
           (Chưa đăng nhập)    (Chưa onboard)      (Đã sẵn sàng)
              AuthPage         OnboardingPage        AppLayout
                                                         │
                         ┌──────────┬──────────┬─────────┴─────────┐
                         ▼          ▼          ▼                   ▼
                     HomePage   ExplorePage DiscoverPage  ChatPage / ProfilePage
```

1. Khi mở ứng dụng, `AppProvider` gọi `detectRuntimeMode()` để quyết định chạy **Live** (Vercel + Supabase) hay **Demo** (`localStorage`).
2. Sau khi đăng nhập (qua Gmail OTP hoặc nút Vào nhanh Demo) và hoàn thiện hồ sơ, người dùng vào `AppLayout` với 5 tab chính.
3. Mọi hành động (đăng bài, thả tim, lưu bài, quẹt thẻ, Super Like, nhắn tin, gửi góp ý, báo cáo) đều cập nhật trực tiếp qua `src/services/api.js` và phản ánh tức thì trên toàn giao diện (kể cả trên `/admin.html`).
