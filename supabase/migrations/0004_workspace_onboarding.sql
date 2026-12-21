-- Afterglow workspace onboarding and creation

alter table public.workspaces
  add column if not exists description text,
  add column if not exists timezone text not null default 'UTC',
  add column if not exists preferences jsonb not null default '{}'::jsonb;

create table if not exists public.workspace_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  draft jsonb not null default '{}'::jsonb,
  current_step integer not null default 1
    check (current_step between 1 and 7),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.workspace_onboarding enable row level security;

drop policy if exists "Users read own workspace onboarding"
  on public.workspace_onboarding;

create policy "Users read own workspace onboarding"
on public.workspace_onboarding
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "Users create own workspace onboarding"
  on public.workspace_onboarding;

create policy "Users create own workspace onboarding"
on public.workspace_onboarding
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "Users update own workspace onboarding"
  on public.workspace_onboarding;

create policy "Users update own workspace onboarding"
on public.workspace_onboarding
for update
to authenticated
using (user_id = auth.uid() and completed_at is null)
with check (user_id = auth.uid());

grant select, insert, update
on public.workspace_onboarding
to authenticated;


create or replace function public.complete_workspace_onboarding(
  input_draft jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid;
  selected_plan text;
  new_workspace_id uuid;
  new_workspace_number text;
  workspace_name text;
  workspace_slug text;
  workspace_description text;
  workspace_timezone text;
  workspace_color text;
  workspace_preferences jsonb;
  department_item jsonb;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'Authentication required.';
  end if;

  if input_draft is null or jsonb_typeof(input_draft) <> 'object' then
    raise exception 'Invalid workspace information.';
  end if;

  select account_plan
  into selected_plan
  from public.profiles
  where id = current_user_id;

  if selected_plan is null then
    raise exception 'Please select an account plan first.';
  end if;

  workspace_name := trim(input_draft ->> 'workspaceName');
  workspace_slug := lower(trim(input_draft ->> 'workspaceSlug'));
  workspace_description := left(
    coalesce(input_draft ->> 'description', ''),
    300
  );
  workspace_timezone := coalesce(
    nullif(input_draft ->> 'timezone', ''),
    'UTC'
  );
  workspace_color := coalesce(
    input_draft #>> '{preferences,brandColor}',
    '#bd7599'
  );
  workspace_preferences := coalesce(
    input_draft -> 'preferences',
    '{}'::jsonb
  );

  if workspace_name is null or length(workspace_name) < 2 then
    raise exception 'Workspace name must contain at least 2 characters.';
  end if;

  if workspace_slug is null
    or length(workspace_slug) < 3
    or workspace_slug !~ '^[a-z0-9-]+$'
  then
    raise exception 'Your workspace URL is invalid.';
  end if;

  if length(workspace_slug) > 40 then
    raise exception 'Your workspace URL is too long.';
  end if;

  if jsonb_typeof(input_draft -> 'departments') <> 'array' then
    raise exception 'Please provide a valid department list.';
  end if;

  if jsonb_array_length(input_draft -> 'departments') > 20 then
    raise exception 'You can create up to 20 departments.';
  end if;

  if exists (
    select 1
    from public.workspace_onboarding
    where user_id = current_user_id
      and completed_at is not null
  ) then
    raise exception 'Your workspace setup has already been completed.';
  end if;

  if exists (
    select 1
    from public.workspaces
    where slug = workspace_slug
  ) then
    raise exception 'That workspace URL is already taken. Please choose another.';
  end if;

  -- Generate a unique ten-digit workspace number.
  loop
    new_workspace_number :=
      floor(random() * 9000000000 + 1000000000)::bigint::text;

    exit when not exists (
      select 1
      from public.workspaces
      where workspace_number = new_workspace_number
    );
  end loop;

  insert into public.workspaces (
    workspace_number,
    name,
    slug,
    plan,
    owner_id,
    brand_color,
    description,
    timezone,
    preferences
  )
  values (
    new_workspace_number,
    workspace_name,
    workspace_slug,
    selected_plan,
    current_user_id,
    workspace_color,
    workspace_description,
    workspace_timezone,
    workspace_preferences
  )
  returning id into new_workspace_id;

  -- Add the creator as the workspace owner.
  insert into public.workspace_members (
    workspace_id,
    user_id,
    title,
    status
  )
  values (
    new_workspace_id,
    current_user_id,
    'Workspace Owner',
    'active'
  );

  -- Create the selected departments.
  for department_item in
    select distinct on (lower(trim(value ->> 'name'))) value
    from jsonb_array_elements(input_draft -> 'departments') as items(value)
    where nullif(trim(value ->> 'name'), '') is not null
    order by lower(trim(value ->> 'name'))
  loop
    insert into public.departments (
      workspace_id,
      name,
      description
    )
    values (
      new_workspace_id,
      left(trim(department_item ->> 'name'), 60),
      coalesce(department_item ->> 'description', '')
    );
  end loop;

  -- Save the completed onboarding record.
  insert into public.workspace_onboarding (
    user_id,
    draft,
    current_step,
    updated_at,
    completed_at
  )
  values (
    current_user_id,
    input_draft,
    7,
    now(),
    now()
  )
  on conflict (user_id)
  do update set
    draft = excluded.draft,
    current_step = 7,
    updated_at = now(),
    completed_at = now();

  return new_workspace_id;
end;
$$;

revoke all on function public.complete_workspace_onboarding(jsonb)
from public;

grant execute on function public.complete_workspace_onboarding(jsonb)
to authenticated;
