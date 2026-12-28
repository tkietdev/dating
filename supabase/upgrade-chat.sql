-- ============================================================================
-- DATTING DUT — Nâng cấp: Lời chào kèm lượt Thích (Hinge) & Nhắn tin thẳng
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

-- 1. Thêm cột intro_message vào bảng swipes
alter table public.swipes
  add column if not exists intro_message text
  check (intro_message is null or char_length(trim(intro_message)) <= 300);

-- 2. Cập nhật RPC swipe_user hỗ trợ lời chào kèm lượt Thích
drop function if exists public.swipe_user(uuid, boolean);
drop function if exists public.swipe_user(uuid, boolean, text);

create or replace function public.swipe_user(
  p_target uuid,
  p_liked boolean,
  p_intro text default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_match_id bigint;
  v_mutual boolean := false;
  v_intro text := nullif(trim(coalesce(p_intro, '')), '');
  v_other_intro text;
  v_new_match boolean := false;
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

  if v_intro is not null and char_length(v_intro) > 300 then
    raise exception 'Lời chào tối đa 300 ký tự.';
  end if;

  insert into public.swipes (swiper_id, target_id, liked, intro_message)
  values (v_me, p_target, p_liked, case when p_liked then v_intro else null end)
  on conflict (swiper_id, target_id) do update
    set liked = excluded.liked,
        intro_message = coalesce(excluded.intro_message, public.swipes.intro_message),
        created_at = now();

  if p_liked then
    select liked, intro_message into v_mutual, v_other_intro
    from public.swipes
    where swiper_id = p_target and target_id = v_me;

    v_mutual := coalesce(v_mutual, false);

    if v_mutual then
      v_a := least(v_me, p_target);
      v_b := greatest(v_me, p_target);

      select id into v_match_id from public.matches where user_a = v_a and user_b = v_b;
      if v_match_id is null then
        insert into public.matches (user_a, user_b)
        values (v_a, v_b)
        returning id into v_match_id;
        v_new_match := true;
      end if;

      -- Đưa lời chào mở đầu vào phòng chat khi vừa match
      if v_new_match then
        if v_other_intro is not null and char_length(trim(v_other_intro)) > 0 then
          insert into public.messages (match_id, sender_id, content)
          values (v_match_id, p_target, trim(v_other_intro));
        end if;
        if v_intro is not null then
          insert into public.messages (match_id, sender_id, content)
          values (v_match_id, v_me, v_intro);
        end if;
      end if;
    end if;
  end if;

  return jsonb_build_object('matched', v_mutual, 'match_id', v_match_id);
end $$;

grant execute on function public.swipe_user(uuid, boolean, text) to authenticated;

-- 3. RPC lấy danh sách người đã Thích bạn kèm lời chào mở đầu (KHÔNG trả về email)
create or replace function public.get_incoming_likes()
returns table (
  swiper_id uuid,
  display_name text,
  birth_year int,
  gender text,
  city text,
  school_name text,
  major text,
  year_of_study int,
  avatar_url text,
  intro_message text,
  liked_at timestamptz
) language sql stable security definer set search_path = '' as $$
  select
    p.id as swiper_id,
    p.display_name,
    p.birth_year,
    p.gender,
    p.city,
    coalesce(s.name, 'Sinh viên Miền Trung') as school_name,
    p.major,
    p.year_of_study,
    p.avatar_url,
    sw.intro_message,
    sw.created_at as liked_at
  from public.swipes sw
  join public.profiles p on p.id = sw.swiper_id
  left join public.schools s on s.domain = p.school_domain
  where sw.target_id = auth.uid()
    and sw.liked = true
    and public.is_active()
    and not p.locked
    and p.onboarded = true
    and not exists (
      select 1 from public.swipes my_sw
      where my_sw.swiper_id = auth.uid() and my_sw.target_id = p.id
    )
    and not exists (
      select 1 from public.matches m
      where m.user_a = least(auth.uid(), p.id) and m.user_b = greatest(auth.uid(), p.id)
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  order by (case when sw.intro_message is not null then 0 else 1 end), sw.created_at desc
  limit 50;
$$;

grant execute on function public.get_incoming_likes() to authenticated;

-- 4. RPC nhắn tin thẳng không cần chờ Match
create or replace function public.start_direct_chat(p_target uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_match_id bigint;
  v_other_intro text;
  v_created boolean := false;
begin
  if not public.is_active() then
    raise exception 'Tài khoản chưa đủ điều kiện hoặc đã bị khóa.';
  end if;
  if v_me = p_target then
    raise exception 'Không thể tự nhắn tin cho chính mình.';
  end if;
  if not exists(select 1 from public.profiles where id = p_target and not locked and age_ok and onboarded) then
    raise exception 'Hồ sơ không tồn tại hoặc không khả dụng.';
  end if;
  if exists(
    select 1 from public.blocks
    where (blocker_id = v_me and blocked_id = p_target)
       or (blocker_id = p_target and blocked_id = v_me)
  ) then
    raise exception 'Không thể nhắn tin với người dùng này.';
  end if;

  -- Ghi nhận đã thích phía mình
  insert into public.swipes (swiper_id, target_id, liked)
  values (v_me, p_target, true)
  on conflict (swiper_id, target_id) do update set liked = true, created_at = now();

  v_a := least(v_me, p_target);
  v_b := greatest(v_me, p_target);

  select id into v_match_id from public.matches where user_a = v_a and user_b = v_b;
  if v_match_id is null then
    insert into public.matches (user_a, user_b)
    values (v_a, v_b)
    returning id into v_match_id;
    v_created := true;
  end if;

  if v_created then
    select intro_message into v_other_intro
    from public.swipes
    where swiper_id = p_target and target_id = v_me and liked = true;
    if v_other_intro is not null and char_length(trim(v_other_intro)) > 0 then
      insert into public.messages (match_id, sender_id, content)
      values (v_match_id, p_target, trim(v_other_intro));
    end if;
  end if;

  return jsonb_build_object('match_id', v_match_id, 'created', v_created);
end $$;

grant execute on function public.start_direct_chat(uuid) to authenticated;
