-- ============================================================================
-- DATTING DUT — Nâng cấp: Thêm chiều cao (height_cm) vào hồ sơ sinh viên
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

alter table public.profiles
  add column if not exists height_cm int
  check (height_cm is null or height_cm between 120 and 230);

-- Cập nhật get_discover_profiles trả thêm height_cm
drop function if exists public.get_discover_profiles(text, int);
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
  height_cm int,
  bio text,
  interests text[],
  avatar_url text,
  photos text[],
  last_seen timestamptz
) language sql stable security definer set search_path = '' as $$
  with me as (
    select * from public.profiles where id = auth.uid() and not locked and age_ok
  )
  select
    p.id, p.display_name, p.birth_year, p.gender, p.city,
    coalesce(s.name, 'Sinh viên Miền Trung') as school_name,
    p.major, p.year_of_study, p.height_cm, p.bio, p.interests, p.avatar_url,
    coalesce(p.photos, '{}') as photos,
    p.last_seen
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
grant execute on function public.get_discover_profiles(text, int) to authenticated;

-- Cập nhật get_public_profile trả thêm height_cm
drop function if exists public.get_public_profile(uuid);
create or replace function public.get_public_profile(p_user_id uuid)
returns table (
  id uuid,
  display_name text,
  birth_year int,
  gender text,
  city text,
  school_name text,
  major text,
  year_of_study int,
  height_cm int,
  bio text,
  interests text[],
  avatar_url text,
  photos text[],
  last_seen timestamptz
) language sql stable security definer set search_path = '' as $$
  select
    p.id,
    p.display_name,
    p.birth_year,
    p.gender,
    p.city,
    coalesce(s.name, 'Sinh viên Miền Trung') as school_name,
    p.major,
    p.year_of_study,
    p.height_cm,
    p.bio,
    p.interests,
    p.avatar_url,
    coalesce(p.photos, '{}') as photos,
    p.last_seen
  from public.profiles p
  left join public.schools s on s.domain = p.school_domain
  where p.id = p_user_id
    and public.is_active()
    and not p.locked
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  limit 1;
$$;
grant execute on function public.get_public_profile(uuid) to authenticated;
