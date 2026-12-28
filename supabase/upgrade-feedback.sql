-- ============================================================================
-- DATTING DUT — Nâng cấp: Hộp góp ý & đề xuất tính năng từ mọi người
-- Chạy file này 1 lần trong Supabase > SQL Editor (an toàn khi chạy lại).
-- ============================================================================

create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references public.profiles(id) on delete set null,
  category text not null default 'tinh_nang'
    check (category in ('tinh_nang', 'giao_dien', 'loi_bug', 'khac')),
  content text not null check (char_length(trim(content)) between 5 and 1000),
  is_anonymous boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'planned', 'done', 'dismissed')),
  admin_reply text check (admin_reply is null or char_length(admin_reply) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_feedback_created_at on public.feedback(created_at desc);

alter table public.feedback enable row level security;

drop policy if exists fb_insert on public.feedback;
create policy fb_insert on public.feedback for insert to authenticated
  with check (user_id = auth.uid() and public.is_active());

drop policy if exists fb_read on public.feedback;
create policy fb_read on public.feedback for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists fb_update on public.feedback;
create policy fb_update on public.feedback for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists fb_delete on public.feedback;
create policy fb_delete on public.feedback for delete to authenticated
  using (public.is_admin());

revoke all on public.feedback from anon, authenticated;
grant select, insert, update, delete on public.feedback to authenticated;

-- Cập nhật thống kê Admin: thêm pending_feedback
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
    'pending_feedback', (select count(*) from public.feedback where status = 'pending'),
    'total_schools', (select count(*) from public.schools)
  ) else '{}'::jsonb end;
$$;
