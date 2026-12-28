-- Migration: restore supported schools as profile choices while auth remains Gmail-only

alter table public.profiles
  drop constraint if exists profiles_school_domain_fkey;

alter table public.schools
  drop constraint if exists schools_domain_check;

delete from public.schools;

insert into public.schools (domain, name, city) values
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
  ('greenwich.edu.vn', 'Greenwich Việt Nam (Đà Nẵng)', 'Đà Nẵng');

do $migration$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.schools'::regclass
      and contype = 'p'
  ) then
    alter table public.schools
      add constraint schools_pkey primary key (domain);
  end if;
end;
$migration$;

alter table public.schools
  add constraint schools_domain_check
  check (domain = lower(domain) and domain ~ '^([a-z0-9-]+\.)+(edu\.vn|udn\.vn)$');

update public.profiles
set school_domain = null
where school_domain is not null
  and not exists (
    select 1 from public.schools where domain = profiles.school_domain
  );

alter table public.profiles
  add constraint profiles_school_domain_fkey
  foreign key (school_domain) references public.schools(domain) on delete set null;

do $migration$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'approved'
  ) then
    execute $function$
      create or replace function public.protect_profile_fields()
      returns trigger language plpgsql security definer set search_path = '' as $body$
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
      end;
      $body$;
    $function$;
  else
    execute $function$
      create or replace function public.protect_profile_fields()
      returns trigger language plpgsql security definer set search_path = '' as $body$
      begin
        if not public.is_admin() then
          new.id := old.id;
          new.email := old.email;
          new.locked := old.locked;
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
      end;
      $body$;
    $function$;
  end if;
end;
$migration$;
