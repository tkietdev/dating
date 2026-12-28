-- ============================================================================
-- THÊM CÁC TRƯỜNG ĐẠI HỌC TẠI HUẾ & ĐÀ NẴNG
-- Chạy file này trong Supabase > SQL Editor (an toàn khi chạy nhiều lần).
-- ============================================================================
insert into public.schools (domain, name, city) values
  -- HUẾ
  ('husc.edu.vn', 'ĐH Khoa học, ĐH Huế', 'Huế'),
  ('huflis.edu.vn', 'ĐH Ngoại ngữ, ĐH Huế', 'Huế'),
  ('hce.edu.vn', 'ĐH Kinh tế, ĐH Huế', 'Huế'),
  ('huemed-univ.edu.vn', 'ĐH Y - Dược, ĐH Huế', 'Huế'),
  ('hueuni.edu.vn', 'Đại học Huế', 'Huế'),
  ('dhsphue.edu.vn', 'ĐH Sư phạm, ĐH Huế', 'Huế'),
  ('huaf.edu.vn', 'ĐH Nông Lâm, ĐH Huế', 'Huế'),
  ('hul.edu.vn', 'ĐH Luật, ĐH Huế', 'Huế'),
  ('hueart.edu.vn', 'ĐH Nghệ thuật, ĐH Huế', 'Huế'),
  ('phuxuan.edu.vn', 'ĐH Phú Xuân', 'Huế'),

  -- ĐÀ NẴNG
  ('sv1.dut.udn.vn', 'ĐH Bách khoa, ĐH Đà Nẵng', 'Đà Nẵng'),
  ('dut.udn.vn', 'ĐH Bách khoa, ĐH Đà Nẵng (dut)', 'Đà Nẵng'),
  ('vku.udn.vn', 'ĐH CNTT&TT Việt - Hàn (VKU)', 'Đà Nẵng'),
  ('sv.ufl.udn.vn', 'ĐH Ngoại ngữ, ĐH Đà Nẵng', 'Đà Nẵng'),
  ('ufl.udn.vn', 'ĐH Ngoại ngữ, ĐH Đà Nẵng (ufl)', 'Đà Nẵng'),
  ('ued.udn.vn', 'ĐH Sư phạm, ĐH Đà Nẵng', 'Đà Nẵng'),
  ('sv.ute.udn.vn', 'ĐH Sư phạm Kỹ thuật, ĐH Đà Nẵng', 'Đà Nẵng'),
  ('due.udn.vn', 'ĐH Kinh tế, ĐH Đà Nẵng', 'Đà Nẵng'),
  ('duytan.edu.vn', 'ĐH Duy Tân', 'Đà Nẵng'),
  ('dtu.edu.vn', 'ĐH Duy Tân (SV)', 'Đà Nẵng'),
  ('dau.edu.vn', 'ĐH Kiến trúc Đà Nẵng', 'Đà Nẵng'),
  ('donga.edu.vn', 'ĐH Đông Á', 'Đà Nẵng'),
  ('fpt.edu.vn', 'ĐH FPT (Cơ sở Đà Nẵng)', 'Đà Nẵng'),
  ('greenwich.edu.vn', 'Greenwich Việt Nam (Đà Nẵng)', 'Đà Nẵng')
on conflict (domain) do update
  set name = excluded.name,
      city = excluded.city;
