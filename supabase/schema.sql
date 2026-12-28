-- ============================================================================
-- DATTING DUT — Full Supabase Database Schema
-- Chạy toàn bộ file này trong Supabase > SQL Editor (trên project mới).
-- ============================================================================

-- 1. BẢNG TRƯỜNG HỌC (Huế & Đà Nẵng)
create table if not exists public.schools (
  domain text primary key check (domain = lower(domain) and domain ~ '^([a-z0-9-]+\.)+(edu\.vn|udn\.vn)$'),
  name text not null check (char_length(name) between 3 and 120),
  city text not null check (city in ('Huế', 'Đà Nẵng')),
  created_at timestamptz not null default now()
);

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
on conflict (domain) do nothing;

-- 2. BẢNG QUẢN TRỊ VIÊN
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. BẢNG HỒ SƠ SINH VIÊN
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  school_domain text references public.schools(domain) on delete set null,
  display_name text check (display_name is null or char_length(display_name) between 2 and 60),
  birth_year int check (birth_year is null or birth_year between 1980 and extract(year from now())::int - 18),
  gender text check (gender is null or gender in ('nam', 'nu', 'khac')),
  seeking text not null default 'tat_ca' check (seeking in ('nam', 'nu', 'tat_ca')),
  city text check (city is null or city in ('Huế', 'Đà Nẵng')),
  major text check (major is null or char_length(major) <= 80),
  year_of_study int check (year_of_study is null or year_of_study between 1 and 6),
  bio text check (bio is null or char_length(bio) <= 400),
  interests text[] not null default '{}',
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  age_ok boolean not null default false,
  onboarded boolean not null default false,
  locked boolean not null default false,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 4. BẢNG LƯỢT THÍCH / BỎ QUA (SWIPES)
create table if not exists public.swipes (
  swiper_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  liked boolean not null,
  intro_message text check (intro_message is null or char_length(trim(intro_message)) <= 300),
  created_at timestamptz not null default now(),
  primary key (swiper_id, target_id),
  check (swiper_id <> target_id)
);

-- 5. BẢNG TƯƠNG HỢP (MATCHES) — luôn chuẩn hóa user_a < user_b
create table if not exists public.matches (
  id bigint generated always as identity primary key,
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

-- 6. BẢNG TIN NHẮN (MESSAGES)
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  match_id bigint not null references public.matches(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_messages_match_id on public.messages(match_id, created_at desc);

-- 7. BẢNG CHẶN (BLOCKS)
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- 8. BẢNG BÁO CÁO VI PHẠM (REPORTS)
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reported_email text check (reported_email is null or char_length(reported_email) <= 200),
  category text not null default 'khac' check (category in ('anh_khong_phu_hop', 'quay_roi', 'gia_mao', 'lua_dao', 'khac')),
  reason text not null check (char_length(trim(reason)) between 3 and 1000),
  status text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 500),
  done boolean not null default false,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ============================================================================
-- HÀM TRỢ GIÚP & BẢO MẬT
-- ============================================================================

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admins where user_id = auth.uid())
$$;

create or replace function public.is_active()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and not locked and age_ok)
$$;

create or replace function public.confirm_age()
returns void language sql security definer set search_path = '' as $$
  update public.profiles set age_ok = true where id = auth.uid()
$$;

-- Bảo vệ các trường nhạy cảm trong profiles khi user thường tự update
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    new.id := old.id;
    new.email := old.email;
    new.school_domain := old.school_domain;
    new.locked := old.locked;
    new.created_at := old.created_at;
    if old.age_ok then
      new.age_ok := true;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_protect_profile on public.profiles;
create trigger trg_protect_profile
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Auth Hook: Chặn đăng ký bằng email ngoài danh sách trường
-- Bật tại: Authentication > Hooks > Before User Created > public.check_school_email
create or replace function public.check_school_email(event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if exists(
    select 1 from public.schools
    where domain = split_part(lower(event->'user'->>'email'), '@', 2)
  ) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object('http_code', 403, 'message', 'Email không thuộc trường được hỗ trợ.')
  );
end $$;
revoke execute on function public.check_school_email(jsonb) from public, anon, authenticated;
grant execute on function public.check_school_email(jsonb) to supabase_auth_admin;

-- Trigger tự động tạo hồ sơ khi đăng ký thành công
create or replace function public.new_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_domain text;
  v_city text;
begin
  v_domain := split_part(lower(new.email), '@', 2);
  select city into v_city from public.schools where domain = v_domain;
  insert into public.profiles (id, email, school_domain, city)
  values (
    new.id,
    lower(new.email),
    case when exists(select 1 from public.schools where domain = v_domain) then v_domain else null end,
    v_city
  );
  return new;
end $$;

drop trigger if exists on_user_created on auth.users;
create trigger on_user_created
  after insert on auth.users
  for each row execute function public.new_profile();

-- ============================================================================
-- CÁC HÀM RPC NGHIỆP VỤ (KHÁM PHÁ, QUẸT, TƯƠNG HỢP, CHẶN, XÓA TK, THỐNG KÊ)
-- ============================================================================

-- Lấy danh sách gợi ý khám phá (KHÔNG trả về email của người khác!)
create or replace function public.get_discover_profiles(p_city text default null, p_limit int default 20)
returns table (
  id uuid,
  display_name text,
  birth_year int,
  gender text,
  city text,
  school_name text,
  major text,
  year_of_study int,
  bio text,
  interests text[],
  avatar_url text
) language sql stable security definer set search_path = '' as $$
  with me as (
    select * from public.profiles where id = auth.uid() and not locked and age_ok
  )
  select
    p.id, p.display_name, p.birth_year, p.gender, p.city,
    coalesce(s.name, 'Sinh viên Miền Trung') as school_name,
    p.major, p.year_of_study, p.bio, p.interests, p.avatar_url
  from public.profiles p
  join me on true
  left join public.schools s on s.domain = p.school_domain
  where p.id <> me.id
    and p.onboarded = true
    and p.age_ok = true
    and p.locked = false
    and (p_city is null or p_city = 'tat_ca' or p.city = p_city)
    and (me.seeking = 'tat_ca' or p.gender = me.seeking)
    and (p.seeking = 'tat_ca' or p.seeking = me.gender)
    and not exists (
      select 1 from public.swipes sw
      where sw.swiper_id = me.id and sw.target_id = p.id
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = me.id and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = me.id)
    )
  order by (case when p.city = me.city then 0 else 1 end), p.last_seen desc, p.created_at desc
  limit greatest(1, least(p_limit, 50));
$$;

-- Quẹt Thích / Bỏ qua & tự tạo match nếu thích nhau
create or replace function public.swipe_user(p_target uuid, p_liked boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_match_id bigint;
  v_mutual boolean := false;
begin
  if not public.is_active() then
    raise exception 'Tài khoản chưa đủ điều kiện hoặc đã bị khóa.';
  end if;
  if v_me = p_target then
    raise exception 'Không thể tự tương tác với chính mình.';
  end if;
  if not exists(select 1 from public.profiles where id = p_target and not locked and age_ok and onboarded) then
    raise exception 'Hồ sơ không tồn tại hoặc không khả dụng.';
  end if;
  if exists(
    select 1 from public.blocks
    where (blocker_id = v_me and blocked_id = p_target)
       or (blocker_id = p_target and blocked_id = v_me)
  ) then
    raise exception 'Không thể tương tác với người dùng này.';
  end if;

  insert into public.swipes (swiper_id, target_id, liked)
  values (v_me, p_target, p_liked)
  on conflict (swiper_id, target_id) do update set liked = excluded.liked, created_at = now();

  if p_liked then
    select exists(
      select 1 from public.swipes
      where swiper_id = p_target and target_id = v_me and liked = true
    ) into v_mutual;

    if v_mutual then
      v_a := least(v_me, p_target);
      v_b := greatest(v_me, p_target);
      insert into public.matches (user_a, user_b)
      values (v_a, v_b)
      on conflict (user_a, user_b) do nothing;
      select id into v_match_id from public.matches where user_a = v_a and user_b = v_b;
    end if;
  end if;

  return jsonb_build_object('matched', v_mutual, 'match_id', v_match_id);
end $$;

-- Lấy danh sách match kèm tin nhắn gần nhất & số chưa đọc
create or replace function public.get_my_matches()
returns table (
  match_id bigint,
  matched_at timestamptz,
  partner_id uuid,
  display_name text,
  birth_year int,
  city text,
  school_name text,
  major text,
  avatar_url text,
  last_message text,
  last_message_at timestamptz,
  last_sender_id uuid,
  unread_count bigint
) language sql stable security definer set search_path = '' as $$
  select
    m.id as match_id,
    m.created_at as matched_at,
    p.id as partner_id,
    p.display_name,
    p.birth_year,
    p.city,
    coalesce(s.name, 'Sinh viên Miền Trung') as school_name,
    p.major,
    p.avatar_url,
    lm.content as last_message,
    lm.created_at as last_message_at,
    lm.sender_id as last_sender_id,
    (
      select count(*) from public.messages msg
      where msg.match_id = m.id and msg.sender_id <> auth.uid() and msg.read_at is null
    ) as unread_count
  from public.matches m
  join public.profiles p on p.id = case when m.user_a = auth.uid() then m.user_b else m.user_a end
  left join public.schools s on s.domain = p.school_domain
  left join lateral (
    select content, created_at, sender_id
    from public.messages msg
    where msg.match_id = m.id
    order by msg.created_at desc
    limit 1
  ) lm on true
  where (m.user_a = auth.uid() or m.user_b = auth.uid())
    and public.is_active()
    and not p.locked
  order by coalesce(lm.created_at, m.created_at) desc;
$$;

-- Đánh dấu tin nhắn đã đọc
create or replace function public.mark_messages_read(p_match_id bigint)
returns void language sql security definer set search_path = '' as $$
  update public.messages
  set read_at = now()
  where match_id = p_match_id
    and sender_id <> auth.uid()
    and read_at is null
    and exists (
      select 1 from public.matches m
      where m.id = p_match_id and (m.user_a = auth.uid() or m.user_b = auth.uid())
    );
$$;

-- Hủy tương hợp (Unmatch)
create or replace function public.unmatch_user(p_match_id bigint)
returns void language sql security definer set search_path = '' as $$
  delete from public.matches
  where id = p_match_id and (user_a = auth.uid() or user_b = auth.uid());
$$;

-- Chặn người dùng & tự hủy tương hợp nếu có
create or replace function public.block_user(p_target uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or auth.uid() = p_target then
    return;
  end if;
  insert into public.blocks (blocker_id, blocked_id)
  values (auth.uid(), p_target)
  on conflict do nothing;

  delete from public.matches
  where (user_a = least(auth.uid(), p_target) and user_b = greatest(auth.uid(), p_target));
end $$;

-- Tự xóa tài khoản của chính mình
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Chưa đăng nhập.';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Thống kê cho trang Admin
create or replace function public.admin_stats()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when public.is_admin() then jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'onboarded_users', (select count(*) from public.profiles where onboarded = true),
    'locked_users', (select count(*) from public.profiles where locked = true),
    'total_matches', (select count(*) from public.matches),
    'total_messages', (select count(*) from public.messages),
    'pending_reports', (select count(*) from public.reports where status = 'pending'),
    'total_schools', (select count(*) from public.schools)
  ) else '{}'::jsonb end;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.schools enable row level security;
alter table public.admins enable row level security;
alter table public.profiles enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

-- schools
drop policy if exists s_read on public.schools;
create policy s_read on public.schools for select using (true);
drop policy if exists s_admin on public.schools;
create policy s_admin on public.schools for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- profiles
drop policy if exists p_read on public.profiles;
create policy p_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists p_update_self on public.profiles;
create policy p_update_self on public.profiles for update to authenticated
  using (id = auth.uid() and not locked) with check (id = auth.uid());
drop policy if exists p_admin on public.profiles;
create policy p_admin on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- swipes
drop policy if exists sw_read on public.swipes;
create policy sw_read on public.swipes for select to authenticated
  using (swiper_id = auth.uid() or public.is_admin());

-- matches
drop policy if exists m_read on public.matches;
create policy m_read on public.matches for select to authenticated
  using ((user_a = auth.uid() or user_b = auth.uid()) and public.is_active());

-- messages
drop policy if exists msg_read on public.messages;
create policy msg_read on public.messages for select to authenticated
  using (
    public.is_active() and exists (
      select 1 from public.matches m
      where m.id = match_id and (m.user_a = auth.uid() or m.user_b = auth.uid())
    )
  );
drop policy if exists msg_insert on public.messages;
create policy msg_insert on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_active()
    and exists (
      select 1 from public.matches m
      where m.id = match_id and (m.user_a = auth.uid() or m.user_b = auth.uid())
    )
  );

-- blocks
drop policy if exists b_read on public.blocks;
create policy b_read on public.blocks for select to authenticated
  using (blocker_id = auth.uid() or public.is_admin());

-- reports
drop policy if exists r_insert on public.reports;
create policy r_insert on public.reports for insert to authenticated
  with check (reporter = auth.uid() and public.is_active());
drop policy if exists r_read on public.reports;
create policy r_read on public.reports for select to authenticated
  using (public.is_admin());
drop policy if exists r_update on public.reports;
create policy r_update on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- QUYỀN TRUY CẬP (GRANTS)
-- ============================================================================

revoke all on public.schools, public.admins, public.profiles, public.swipes,
              public.matches, public.messages, public.blocks, public.reports
  from anon, authenticated;

grant select on public.schools to anon, authenticated;
grant insert, delete, update on public.schools to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.swipes, public.matches, public.blocks to authenticated;
grant select, insert on public.messages to authenticated;
grant select, insert, update on public.reports to authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_active() to authenticated;
grant execute on function public.confirm_age() to authenticated;
grant execute on function public.get_discover_profiles(text, int) to authenticated;
grant execute on function public.swipe_user(uuid, boolean) to authenticated;
grant execute on function public.get_my_matches() to authenticated;
grant execute on function public.mark_messages_read(bigint) to authenticated;
grant execute on function public.unmatch_user(bigint) to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.admin_stats() to authenticated;

-- ============================================================================
-- STORAGE BUCKET CHO ẢNH ĐẠI DIỆN (AVATARS)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatars_user_upload" on storage.objects;
create policy "avatars_user_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_user_update" on storage.objects;
create policy "avatars_user_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_user_delete" on storage.objects;
create policy "avatars_user_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- REALTIME (CHO TIN NHẮN & TƯƠNG HỢP THỜI GIAN THỰC)
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- SAU KHI bạn đã đăng nhập web 1 lần, chạy riêng dòng này (thay email của bạn)
-- để cấp quyền admin:
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'masv@husc.edu.vn';
-- ============================================================================
