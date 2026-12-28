-- ============================================================================
-- DATTING DUT — Phòng Chat Chung (Sảnh chung Huế & Đà Nẵng)
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

create table if not exists public.global_messages (
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_global_messages_created_at
  on public.global_messages(created_at desc);

alter table public.global_messages enable row level security;

drop policy if exists gm_read on public.global_messages;
create policy gm_read on public.global_messages for select to authenticated
  using (public.is_active());

drop policy if exists gm_insert on public.global_messages;
create policy gm_insert on public.global_messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_active());

drop policy if exists gm_delete on public.global_messages;
create policy gm_delete on public.global_messages for delete to authenticated
  using (sender_id = auth.uid() or public.is_admin());

revoke all on public.global_messages from anon, authenticated;
grant select, insert, delete on public.global_messages to authenticated;

-- Lấy danh sách tin nhắn sảnh chung kèm tên & trường (KHÔNG trả về email!)
create or replace function public.get_global_messages(p_limit int default 80)
returns table (
  id bigint,
  sender_id uuid,
  content text,
  created_at timestamptz,
  display_name text,
  avatar_url text,
  school_name text,
  city text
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
      p.city
    from public.global_messages gm
    join public.profiles p on p.id = gm.sender_id
    left join public.schools s on s.domain = p.school_domain
    where public.is_active()
      and not p.locked
    order by gm.created_at desc
    limit greatest(1, least(p_limit, 200))
  ) sub
  order by sub.created_at asc;
$$;

grant execute on function public.get_global_messages(int) to authenticated;

-- Bật Realtime cho phòng chat chung
do $$
begin
  alter publication supabase_realtime add table public.global_messages;
exception when duplicate_object then null;
end $$;
