
begin;

alter table public.departments
  add column if not exists color text not null default '#bd7599',
  add column if not exists archived boolean not null default false;

alter table public.department_members
  add column if not exists is_lead boolean not null default false;

create table if not exists public.logbook_categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null
    references public.workspaces(id) on delete cascade,
  name text not null,
  color text not null default '#bd7599',
  unique(workspace_id, name)
);

alter table public.logbook_entries
  add column if not exists category_id uuid
    references public.logbook_categories(id);

alter table public.logbook_categories enable row level security;

drop policy if exists "Owners manage categories"
  on public.logbook_categories;

create policy "Owners manage categories"
on public.logbook_categories
for all to authenticated
using (public.is_workspace_owner(workspace_id))
with check (public.is_workspace_owner(workspace_id));

-- Restrict disciplinary records to workspace owners.

drop policy if exists "Members view logbooks"
  on public.logbook_entries;

drop policy if exists "Members create logbooks"
  on public.logbook_entries;

drop policy if exists "Owners manage logbooks"
  on public.logbook_entries;

create policy "Owners read logbooks"
on public.logbook_entries
for select to authenticated
using (public.is_workspace_owner(workspace_id));

create policy "Owners create logbooks"
on public.logbook_entries
for insert to authenticated
with check (
  public.is_workspace_owner(workspace_id)
  and actor_user_id = auth.uid()
);

-- Permit staff names to be read by their workspace owner.

create or replace function public.can_view_staff_profile(
  target_user uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members m
    join public.workspaces w on w.id = m.workspace_id
    where m.user_id = target_user
      and w.owner_id = auth.uid()
  );
$$;

-- Expose only directory information, not private account fields.

create or replace function public.workspace_staff_directory(
  target_workspace uuid
)
returns table (
  id uuid,
  user_id uuid,
  display_name text,
  title text,
  status text,
  joined_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    m.id,
    m.user_id,
    coalesce(p.display_name, 'Staff member'),
    m.title,
    m.status,
    m.joined_at
  from public.workspace_members m
  join public.profiles p on p.id = m.user_id
  where m.workspace_id = target_workspace
    and public.is_workspace_owner(target_workspace)
  order by m.joined_at;
$$;

-- Add an existing Afterglow user using their Discord ID.

create or replace function public.add_workspace_staff(
  target_workspace uuid,
  target_discord_id text,
  staff_title text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_user uuid;
begin
  if not public.is_workspace_owner(target_workspace) then
    raise exception 'Access denied';
  end if;

  select id into target_user
  from public.profiles
  where discord_user_id = target_discord_id;

  if target_user is null then
    raise exception 'This user must create an Afterglow account first';
  end if;

  insert into public.workspace_members (
    workspace_id, user_id, title, status
  )
  values (
    target_workspace,
    target_user,
    coalesce(nullif(trim(staff_title), ''), 'Staff member'),
    'active'
  )
  on conflict (workspace_id, user_id)
  do nothing;
end;
$$;

-- Protect the workspace owner from dismissal or demotion.

create or replace function public.protect_workspace_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.workspaces w
    where w.id = old.workspace_id
      and w.owner_id = old.user_id
  ) then
    if tg_op = 'DELETE' then
      raise exception 'The workspace owner cannot be removed';
    end if;

    if new.status <> 'active'
      or new.user_id <> old.user_id
      or new.workspace_id <> old.workspace_id
      or new.title is distinct from old.title then
      raise exception 'The workspace owner cannot be modified';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_workspace_owner
  on public.workspace_members;

create trigger protect_workspace_owner
before update or delete on public.workspace_members
for each row execute function public.protect_workspace_owner();

-- Prevent assignments between unrelated workspaces.

create or replace function public.validate_department_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.departments d
    join public.workspace_members m
      on m.workspace_id = d.workspace_id
    where d.id = new.department_id
      and m.id = new.member_id
      and m.status = 'active'
      and not d.archived
  ) then
    raise exception 'Invalid department assignment';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_department_assignment
  on public.department_members;

create trigger validate_department_assignment
before insert or update on public.department_members
for each row
execute function public.validate_department_assignment();

-- Prevent cross-workspace disciplinary records.

create or replace function public.validate_logbook_entry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.subject_member_id is not null
    and not exists (
      select 1 from public.workspace_members
      where id = new.subject_member_id
        and workspace_id = new.workspace_id
    ) then
    raise exception 'Invalid staff member';
  end if;

  if new.category_id is not null
    and not exists (
      select 1 from public.logbook_categories
      where id = new.category_id
        and workspace_id = new.workspace_id
    ) then
    raise exception 'Invalid logbook category';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_logbook_entry
  on public.logbook_entries;

create trigger validate_logbook_entry
before insert or update on public.logbook_entries
for each row execute function public.validate_logbook_entry();

grant select on public.workspace_members to authenticated;
grant update (title, status) on public.workspace_members to authenticated;

grant select, insert, update
on public.departments to authenticated;

grant select, insert, update, delete
on public.department_members to authenticated;

grant select, insert
on public.logbook_entries to authenticated;

grant select, insert, update
on public.logbook_categories to authenticated;

revoke update, delete, truncate
on public.logbook_entries from authenticated, anon;

revoke all on function
public.workspace_staff_directory(uuid) from public, anon;

revoke all on function
public.add_workspace_staff(uuid, text, text) from public, anon;

grant execute on function
public.workspace_staff_directory(uuid) to authenticated;

grant execute on function
public.add_workspace_staff(uuid, text, text) to authenticated;

commit;
