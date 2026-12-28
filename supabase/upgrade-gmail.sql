-- Migration: chuyen he thong xac thuc sang chi chap nhan Gmail

-- 1. Bo lien ket truong cu de co the thay doi bang schools
alter table if exists public.profiles
  drop constraint if exists profiles_school_domain_fkey;

alter table if exists public.schools
  drop constraint if exists schools_pkey,
  drop constraint if exists schools_domain_check;

-- 2. Giai phong school_domain cu cho profile
update public.profiles
set school_domain = null
where school_domain is not null;

-- 3. Xoa danh sach duoi truong cu va khoi tao du lieu Gmail
delete from public.schools;

insert into public.schools (domain, name, city) values
  ('gmail.com', 'Sinh viên Miền Trung', 'Đà Nẵng');

alter table if exists public.schools
  add constraint schools_domain_check
  check (domain = lower(domain) and domain = 'gmail.com'),
  add constraint schools_pkey primary key (domain);

-- Khong them lai foreign key vi ban chi can mot duoi Gmail

-- 4. Chan moi tai khoan moi khong dung Gmail
create or replace function public.check_school_email(event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if split_part(lower(event->'user'->>'email'), '@', 2) = 'gmail.com' then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error',
    jsonb_build_object(
      'http_code', 403,
      'message', 'Vui long su dung dia chi Gmail (@gmail.com).'
    )
  );
end $$;

revoke execute on function public.check_school_email(jsonb) from public, anon, authenticated;
grant execute on function public.check_school_email(jsonb) to supabase_auth_admin;

-- 5. Tao profile moi voi school_domain rong
create or replace function public.new_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, school_domain, city)
  values (new.id, lower(new.email), null, null);
  return new;
end $$;
