-- ============================================================================
-- DATTING DUT — Nâng cấp: Trả lời lại tin nhắn (Reply / Quote)
-- Áp dụng cho cả Sảnh chung (global_messages) & Chat 1-1 (messages).
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

-- 1. Thêm cột reply_to_id vào global_messages và messages
alter table public.global_messages
  add column if not exists reply_to_id bigint references public.global_messages(id) on delete set null;

alter table public.messages
  add column if not exists reply_to_id bigint references public.messages(id) on delete set null;

-- 2. Cập nhật get_global_messages: trả thêm thông tin tin nhắn gốc được trả lời
drop function if exists public.get_global_messages(int);
create or replace function public.get_global_messages(p_limit int default 80)
returns table (
  id bigint,
  sender_id uuid,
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
      gm.sender_id,
      gm.content,
      gm.created_at,
      coalesce(p.display_name, 'Sinh viên') as display_name,
      p.avatar_url,
      coalesce(s.name, 'Miền Trung') as school_name,
      p.city,
      gm.reply_to_id,
      case when rgm.id is not null then coalesce(rp.display_name, 'Sinh viên') else null end as reply_sender_name,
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
