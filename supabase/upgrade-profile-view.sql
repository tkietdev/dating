-- ============================================================================
-- DATTING DUT — Nâng cấp: Xem hồ sơ người khác từ Sảnh chung / Chat 1-1
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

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
