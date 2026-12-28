-- ============================================================================
-- DATTING DUT — Nâng cấp: Chat ẩn danh ở Sảnh chung (bảo mật phía server)
-- Người gửi vẫn được lưu sender_id để Admin kiểm duyệt & chống quấy rối,
-- nhưng người xem khác KHÔNG nhận được sender_id, tên, ảnh, trường thật.
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

alter table public.global_messages
  add column if not exists is_anonymous boolean not null default false;

drop function if exists public.get_global_messages(int);
create or replace function public.get_global_messages(p_limit int default 80)
returns table (
  id bigint,
  sender_id uuid,
  is_mine boolean,
  is_anonymous boolean,
  content text,
  created_at timestamptz,
  display_name text,
  avatar_url text,
  school_name text,
  city text,
  reply_to_id bigint,
  reply_sender_name text,
  reply_content text
) language sql stable security definer set search_path = '' as $$
  select * from (
    select
      gm.id,
      case
        when gm.is_anonymous and gm.sender_id <> auth.uid() and not public.is_admin()
        then null::uuid
        else gm.sender_id
      end as sender_id,
      (gm.sender_id = auth.uid()) as is_mine,
      gm.is_anonymous,
      gm.content,
      gm.created_at,
      case
        when gm.is_anonymous and gm.sender_id <> auth.uid() and not public.is_admin()
        then 'Sinh viên ẩn danh'
        else coalesce(p.display_name, 'Sinh viên')
      end as display_name,
      case
        when gm.is_anonymous and gm.sender_id <> auth.uid() and not public.is_admin()
        then null::text
        else p.avatar_url
      end as avatar_url,
      case
        when gm.is_anonymous and gm.sender_id <> auth.uid() and not public.is_admin()
        then 'Ẩn danh'
        else coalesce(s.name, 'Miền Trung')
      end as school_name,
      case
        when gm.is_anonymous and gm.sender_id <> auth.uid() and not public.is_admin()
        then null::text
        else p.city
      end as city,
      gm.reply_to_id,
      case
        when rgm.id is null then null
        when rgm.is_anonymous and rgm.sender_id <> auth.uid() and not public.is_admin()
        then 'Sinh viên ẩn danh'
        else coalesce(rp.display_name, 'Sinh viên')
      end as reply_sender_name,
      rgm.content as reply_content
    from public.global_messages gm
    join public.profiles p on p.id = gm.sender_id
    left join public.schools s on s.domain = p.school_domain
    left join public.global_messages rgm on rgm.id = gm.reply_to_id
    left join public.profiles rp on rp.id = rgm.sender_id
    where public.is_active()
      and not p.locked
    order by gm.created_at desc
    limit greatest(1, least(p_limit, 200))
  ) sub
  order by sub.created_at asc;
$$;
grant execute on function public.get_global_messages(int) to authenticated;
