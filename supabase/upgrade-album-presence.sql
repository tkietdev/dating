-- ============================================================================
-- DATTING DUT — Nâng cấp: Album nhiều ảnh (tối đa 4 ảnh) & Trạng thái hoạt động
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

-- 1. Thêm cột photos vào bảng profiles (tối đa 4 ảnh)
alter table public.profiles
  add column if not exists photos text[] not null default '{}';

alter table public.profiles
  drop constraint if exists profiles_photos_max_4;
alter table public.profiles
  add constraint profiles_photos_max_4
  check (coalesce(array_length(photos, 1), 0) <= 4);

-- 2. Đồng bộ avatar_url hiện có sang mảng photos nếu photos đang trống
update public.profiles
set photos = array[avatar_url]
where avatar_url is not null
  and coalesce(array_length(photos, 1), 0) = 0;

-- 3. RPC cập nhật thời điểm hoạt động gần nhất (last_seen)
create or replace function public.touch_last_seen()
returns void language sql security definer set search_path = '' as $$
  update public.profiles
  set last_seen = now()
  where id = auth.uid() and not locked;
$$;
grant execute on function public.touch_last_seen() to authenticated;

-- 4. Cập nhật get_discover_profiles: trả thêm photos & last_seen
--    (giữ điều kiện approved = true và KHÔNG trả về email)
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
    p.major, p.year_of_study, p.bio, p.interests, p.avatar_url,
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

-- 5. Cập nhật get_my_matches: trả thêm last_seen của người kia
drop function if exists public.get_my_matches();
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
  unread_count bigint,
  last_seen timestamptz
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
    ) as unread_count,
    p.last_seen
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
grant execute on function public.get_my_matches() to authenticated;
