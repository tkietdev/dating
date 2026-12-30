# Giao lưu kết nối

Ứng dụng web hẹn hò dành cho sinh viên các trường đại học tại **Huế** và **Đà Nẵng**.

## Cấu trúc dự án

```text
dating/
├── index.html                  # Trang ứng dụng chính
├── admin.html                  # Trang quản trị
├── css/
│   └── style.css               # Giao diện (mobile-first, light/dark mode, admin)
├── js/
│   ├── config.js               # Cấu hình Supabase, hằng số, helpers, dữ liệu demo
│   ├── supabase-proxy-client.js # Client gọi API cùng origin, không lưu JWT ở trình duyệt
│   ├── app.js                  # Logic ứng dụng chính
│   └── admin.js                # Logic trang quản trị
├── api/
│   ├── supabase.js              # Proxy dữ liệu
│   ├── auth/                    # OTP, session & sign-out
│   └── storage/upload.js        # Upload ảnh
├── lib/
│   └── supabase-api.js          # Logic dùng chung cho Vercel Functions
├── supabase/
│   └── schema.sql              # SQL schema, RLS, RPC & Storage
├── docs/
│   └── HUONG-DAN.md            # Hướng dẫn cấu hình & triển khai Supabase
└── legacy/
    └── hen-ho-mien-trung.html  # Bản thử single-file ban đầu (lưu tham khảo)
```

## Chạy thử nhanh

Tại thư mục gốc `n:\dating`:

```powershell
python -m http.server 8000
```

- Ứng dụng chính: `http://localhost:8000/index.html`
- Trang quản trị: `http://localhost:8000/admin.html`

> Khi chưa cấu hình `SUPABASE_URL` và `SUPABASE_ANON_KEY` trong `js/config.js`, ứng dụng tự động chạy ở **chế độ xem thử cục bộ** (`localStorage`).

Chế độ live cần Vercel Functions; xem hướng dẫn cấu hình Supabase và deploy tại [docs/HUONG-DAN.md](docs/HUONG-DAN.md).
