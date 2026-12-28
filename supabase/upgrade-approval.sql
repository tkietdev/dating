-- ============================================================================
-- DATTING DUT — Nâng cấp: Admin duyệt hồ sơ (sau khi đã xác thực OTP)
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

-- 1. Thêm cột approved (mặc định false cho hồ sơ mới)
alter table public.profiles
  add column if not exists approved boolean not null default false;

-- 2. Tự động duyệt các hồ sơ cũ đã hoàn tất & tất cả admin hiện có
--    (để người dùng đang hoạt động không bị biến mất đột ngột)
update public.profiles
set approved = true
where onboarded = true
   or id in (select user_id from public.admins);

-- 3. Bảo vệ cột approved: user thường KHÔNG thể tự duyệt chính mình từ Console
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    new.id := old.id;
    new.email := old.email;
    new.locked := old.locked;
    new.approved := old.approved;
    new.created_at := old.created_at;
    if old.age_ok then
      new.age_ok := true;
    end if;
    if new.school_domain is not null and not exists (
      select 1 from public.schools
      where domain = new.school_domain and city = new.city
    ) then
      raise exception 'Trường học không hợp lệ.';
    end if;
  end if;
  return new;
end $$;

-- 4. Cập nhật get_discover_profiles: chỉ hiện hồ sơ đã được Admin duyệt (approved = true)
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
    and p.approved = true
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

-- 5. Cập nhật admin_stats(): thêm số hồ sơ đang chờ duyệt
create or replace function public.admin_stats()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when public.is_admin() then jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'onboarded_users', (select count(*) from public.profiles where onboarded = true),
    'pending_approval', (select count(*) from public.profiles where onboarded = true and not approved and not locked),
    'locked_users', (select count(*) from public.profiles where locked = true),
    'total_matches', (select count(*) from public.matches),
    'total_messages', (select count(*) from public.messages),
    'pending_reports', (select count(*) from public.reports where status = 'pending'),
    'total_schools', (select count(*) from public.schools)
  ) else '{}'::jsonb end;
$$;
