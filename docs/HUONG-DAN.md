# Hướng dẫn cài đặt — Giao lưu kết nối

Ứng dụng web hẹn hò dành cho sinh viên các trường đại học tại **Huế** và **Đà Nẵng**.
Hỗ trợ 2 chế độ:
- **Chế độ xem thử cục bộ (mặc định khi chưa cấu hình Supabase)**: mở thẳng `index.html` hoặc `admin.html` để trải nghiệm đầy đủ đăng nhập OTP giả lập, tạo hồ sơ, quẹt khám phá, match, nhắn tin, báo cáo và trang quản trị.
- **Chế độ chạy thật với Supabase**: làm theo các bước dưới đây.

## Các bước triển khai thật với Supabase

1. Tạo project mới tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor**, dán toàn bộ nội dung file `supabase/schema.sql` và nhấn **Run**.
   File này sẽ tạo:
   - Các bảng: `schools`, `admins`, `profiles`, `swipes`, `matches`, `messages`, `blocks`, `reports`
   - Toàn bộ RLS policies bảo mật và hàm RPC (`get_discover_profiles`, `swipe_user`, `get_my_matches`, `block_user`, `unmatch_user`, `delete_my_account`, `admin_stats`, ...)
   - Storage bucket `avatars` để người dùng tải ảnh đại diện
   - Chính sách RLS cho các bảng và bucket ảnh
   Nếu project đã chạy schema cũ và migration Gmail, chạy thêm `supabase/upgrade-profile-school.sql` để khôi phục danh sách trường và cho phép lưu trường trong hồ sơ.
3. Vào **Authentication > Hooks**: bật **Before User Created**, loại **Postgres**, chọn hàm `public.check_school_email` để chỉ chấp nhận Gmail.
4. Vào **Authentication > SMTP Settings**: cấu hình SMTP riêng (Brevo, Resend...). SMTP mặc định của Supabase chỉ gửi được cho thành viên trong team.
5. Vào **Authentication > Email Templates**: ở cả mẫu **Confirm signup** và **Magic link**, thay nội dung link bằng mã OTP:
   ```html
   <p>Mã xác thực Giao lưu kết nối của bạn: <strong>{{ .Token }}</strong></p>
   ```
6. Vào **Project Settings > API Keys**, lấy **Project URL** và **publishable/anon key**. Không dùng `service_role`/`secret` key. Điền URL và publishable/anon key vào `js/config.js` để bật chế độ live:
   ```js
   const SUPABASE_URL = 'https://xxxxx.supabase.co';
   const SUPABASE_ANON_KEY = 'sb_publishable_...';
   ```
7. Trong Vercel, thêm hai Environment Variables cho các môi trường deploy:
   - `SUPABASE_URL`: cùng Project URL ở bước trên.
   - `SUPABASE_ANON_KEY`: cùng publishable/anon key ở bước trên.

   Đây là API key public của Supabase, không phải secret. Không đặt `service_role` hoặc secret key vào frontend hay Vercel Function.
8. Chạy thử live cục bộ bằng Vercel CLI (`vercel dev`) sau khi đặt hai biến môi trường trong PowerShell:
   ```powershell
   $env:SUPABASE_URL = 'https://xxxxx.supabase.co'
   $env:SUPABASE_ANON_KEY = 'sb_publishable_...'
   vercel dev
   ```
   Mở URL mà Vercel CLI hiển thị. Không dùng `python -m http.server` cho chế độ live vì máy chủ tĩnh không chạy các endpoint `/api`.
9. Đăng nhập bằng Gmail của bạn 1 lần, rồi chạy dòng SQL này trong Supabase SQL Editor (thay đúng email của bạn) để cấp quyền admin:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'ten@gmail.com';
   ```
   Sau đó mở trang `admin.html` cùng origin.
10. Deploy thư mục gốc lên **Vercel**. Các endpoint xác thực và Supabase proxy trong `api/` cần Vercel Functions; deploy như static site trên Netlify/Cloudflare Pages không cung cấp các endpoint này.

## Phiên đăng nhập & bảo mật

- OTP được xác minh bởi Vercel Function; access token và refresh token chỉ được lưu trong cookie `HttpOnly`, `Secure` (production), `SameSite=Lax`. JavaScript không đọc được token.
- Các truy vấn dữ liệu và upload ảnh đi qua API cùng origin. Function chỉ dùng publishable/anon key; quyền truy cập dữ liệu vẫn do JWT người dùng và Supabase RLS kiểm soát.
- Vì JWT không được đưa vào trình duyệt, Supabase Realtime không kết nối trực tiếp; tin nhắn và cập nhật match được làm mới định kỳ mỗi 8 giây khi tab đang mở.
- Đảm bảo Vercel và frontend dùng cùng một Supabase project. Sau khi đổi biến môi trường, redeploy ứng dụng.

## Tính năng đã hoàn thiện
-- **Xác thực Gmail**: chỉ cho phép địa chỉ `@gmail.com`, OTP 6 số có đếm ngược gửi lại, xác nhận đủ 18+.
- **Hồ sơ cá nhân**: tải ảnh đại diện, năm sinh, giới tính, đối tượng tìm kiếm, khu vực, ngành học, năm học, bio, tối đa 6 sở thích.
- **Khám phá (Discover)**: thẻ vuốt/nút Thích (♥) & Bỏ qua (✕), phím tắt `←` / `→`, lọc thành phố, màn hình chúc mừng khi Match.
- **Nhắn tin & Tương hợp**: danh sách tương hợp mới, tin nhắn gần nhất, badge chưa đọc, cập nhật định kỳ, hủy tương hợp (Unmatch), chặn (Block), báo cáo (Report).
- **Quyền riêng tư & An toàn**: ẩn email người khác trong RPC khám phá/chat, tự xóa tài khoản vĩnh viễn, giao diện Sáng / Tối / Tự động.
- **Trang Quản trị (`admin.html`)**: thẻ thống kê tổng quan, quản lý trường (Huế/Đà Nẵng), tìm kiếm & khóa/mở khóa người dùng, lọc & xử lý báo cáo vi phạm.

## Lưu ý trước khi mở public
- Nên bật thêm **CAPTCHA** (Cloudflare Turnstile / hCaptcha) trong **Authentication > Bot and Abuse Protection** của Supabase để chống spam gửi mã OTP.
- Xóa trường chỉ chặn đăng ký mới, tài khoản đã có vẫn đăng nhập được — muốn chặn hãy khóa tài khoản trong trang Quản trị.
