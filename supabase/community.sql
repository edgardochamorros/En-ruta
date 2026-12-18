-- EN RUTA / RUTA 360 - COMUNIDAD
-- Ejecutar una vez en Supabase > SQL Editor. No modifica tablas existentes.
create extension if not exists pgcrypto;

create table if not exists public.ruta360_groups (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(trim(name)) between 2 and 70),
 description text not null default '',
 origin text,
 destination text,
 departure_at timestamptz,
 is_private boolean not null default false,
 invite_code text not null unique default upper(substr(encode(gen_random_bytes(8),'hex'),1,10)),
 created_by uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table if not exists public.ruta360_group_members (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.ruta360_groups(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check(role in ('owner','member')),
 status text not null default 'active' check(status in ('active','pending')),
 created_at timestamptz not null default now(),
 unique(group_id,user_id)
);
create index if not exists ruta360_groups_created_idx on public.ruta360_groups(created_at desc);
create index if not exists ruta360_members_group_idx on public.ruta360_group_members(group_id);
create index if not exists ruta360_members_user_idx on public.ruta360_group_members(user_id);
alter table public.ruta360_groups enable row level security;
alter table public.ruta360_group_members enable row level security;

-- Funciones SECURITY DEFINER evitan políticas RLS recursivas entre ambas tablas.
create or replace function public.ruta360_is_group_owner(p_group uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.ruta360_groups g where g.id=p_group and g.created_by=auth.uid());
$$;
create or replace function public.ruta360_is_group_member(p_group uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.ruta360_group_members m where m.group_id=p_group and m.user_id=auth.uid() and m.status='active');
$$;
revoke all on function public.ruta360_is_group_owner(uuid) from public;
revoke all on function public.ruta360_is_group_member(uuid) from public;
grant execute on function public.ruta360_is_group_owner(uuid) to authenticated;
grant execute on function public.ruta360_is_group_member(uuid) to authenticated;

drop policy if exists "ruta360 groups read" on public.ruta360_groups;
create policy "ruta360 groups read" on public.ruta360_groups for select to authenticated
using(is_private=false or created_by=auth.uid() or public.ruta360_is_group_member(id));
drop policy if exists "ruta360 groups create" on public.ruta360_groups;
create policy "ruta360 groups create" on public.ruta360_groups for insert to authenticated with check(created_by=auth.uid());
drop policy if exists "ruta360 groups update" on public.ruta360_groups;
create policy "ruta360 groups update" on public.ruta360_groups for update to authenticated using(created_by=auth.uid()) with check(created_by=auth.uid());
drop policy if exists "ruta360 groups delete" on public.ruta360_groups;
create policy "ruta360 groups delete" on public.ruta360_groups for delete to authenticated using(created_by=auth.uid());

drop policy if exists "ruta360 members read" on public.ruta360_group_members;
create policy "ruta360 members read" on public.ruta360_group_members for select to authenticated
using(user_id=auth.uid() or public.ruta360_is_group_owner(group_id) or public.ruta360_is_group_member(group_id));
drop policy if exists "ruta360 members join" on public.ruta360_group_members;
create policy "ruta360 members join" on public.ruta360_group_members for insert to authenticated with check(user_id=auth.uid() and role='member');
drop policy if exists "ruta360 members manage" on public.ruta360_group_members;
create policy "ruta360 members manage" on public.ruta360_group_members for update to authenticated
using(public.ruta360_is_group_owner(group_id)) with check(public.ruta360_is_group_owner(group_id));
drop policy if exists "ruta360 members leave" on public.ruta360_group_members;
create policy "ruta360 members leave" on public.ruta360_group_members for delete to authenticated using(user_id=auth.uid() or public.ruta360_is_group_owner(group_id));

create or replace function public.ruta360_member_status_guard()
returns trigger language plpgsql security definer set search_path=public as $$
declare private_group boolean;
begin
 select is_private into private_group from public.ruta360_groups where id=new.group_id;
 if not found then raise exception 'Grupo no encontrado'; end if;
 if new.role='owner' then
  if not exists(select 1 from public.ruta360_groups where id=new.group_id and created_by=new.user_id) then raise exception 'Administrador no válido'; end if;
  new.status:='active';
 else
  new.status:=case when private_group then 'pending' else 'active' end;
 end if;
 return new;
end; $$;
drop trigger if exists ruta360_member_status_guard on public.ruta360_group_members;
create trigger ruta360_member_status_guard before insert on public.ruta360_group_members for each row execute function public.ruta360_member_status_guard();

create or replace function public.ruta360_create_owner_membership()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.ruta360_group_members(group_id,user_id,role,status) values(new.id,new.created_by,'owner','active') on conflict(group_id,user_id) do nothing;
 return new;
end; $$;
drop trigger if exists ruta360_create_owner_membership on public.ruta360_groups;
create trigger ruta360_create_owner_membership after insert on public.ruta360_groups for each row execute function public.ruta360_create_owner_membership();

create or replace function public.ruta360_join_group_by_code(p_code text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare g public.ruta360_groups; s text;
begin
 if auth.uid() is null then raise exception 'Debes iniciar sesión'; end if;
 select * into g from public.ruta360_groups where invite_code=upper(trim(p_code)) limit 1;
 if g.id is null then raise exception 'Código de invitación no válido'; end if;
 if g.created_by=auth.uid() then return jsonb_build_object('status','owner','group_id',g.id); end if;
 insert into public.ruta360_group_members(group_id,user_id,role) values(g.id,auth.uid(),'member')
 on conflict(group_id,user_id) do update set user_id=excluded.user_id returning status into s;
 return jsonb_build_object('status',s,'group_id',g.id);
end; $$;
revoke all on function public.ruta360_join_group_by_code(text) from public;
grant execute on function public.ruta360_join_group_by_code(text) to authenticated;
grant select,insert,update,delete on public.ruta360_groups to authenticated;
grant select,insert,update,delete on public.ruta360_group_members to authenticated;