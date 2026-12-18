-- EN RUTA / RUTA 360 - PERFIL SOS Y SALUD
-- Ejecutar una vez en Supabase > SQL Editor.
-- Crea una tabla nueva; no modifica ni elimina tablas existentes.
create table if not exists public.ruta360_emergency_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 full_name text,
 birth_date date,
 blood_type text check(blood_type is null or blood_type in ('No lo sé','O+','O-','A+','A-','B+','B-','AB+','AB-')),
 allergies text,
 conditions text,
 medications text,
 disabilities text,
 emergency_contact_name text,
 emergency_contact_phone text,
 emergency_contact_relation text,
 additional_info text,
 updated_at timestamptz not null default now()
);
alter table public.ruta360_emergency_profiles enable row level security;
drop policy if exists "Users read own SOS profile" on public.ruta360_emergency_profiles;
create policy "Users read own SOS profile"
on public.ruta360_emergency_profiles for select to authenticated
using(user_id=auth.uid());
drop policy if exists "Users create own SOS profile" on public.ruta360_emergency_profiles;
create policy "Users create own SOS profile"
on public.ruta360_emergency_profiles for insert to authenticated
with check(user_id=auth.uid());
drop policy if exists "Users update own SOS profile" on public.ruta360_emergency_profiles;
create policy "Users update own SOS profile"
on public.ruta360_emergency_profiles for update to authenticated
using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists "Users delete own SOS profile" on public.ruta360_emergency_profiles;
create policy "Users delete own SOS profile"
on public.ruta360_emergency_profiles for delete to authenticated
using(user_id=auth.uid());
grant select,insert,update,delete on public.ruta360_emergency_profiles to authenticated;

create or replace function public.ruta360_set_profile_updated_at()
returns trigger language plpgsql set search_path=public as $$
begin new.updated_at=now(); return new; end; $$;
drop trigger if exists ruta360_profile_updated_at on public.ruta360_emergency_profiles;
create trigger ruta360_profile_updated_at before update on public.ruta360_emergency_profiles
for each row execute function public.ruta360_set_profile_updated_at();