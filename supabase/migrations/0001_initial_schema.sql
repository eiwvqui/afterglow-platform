-- Afterglow initial schema. Run in the Supabase SQL editor.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  discord_user_id text unique,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  workspace_number char(10) not null unique,
  name text not null,
  slug text not null unique,
  plan text not null default 'free' check (plan in ('free','premium')),
  owner_id uuid not null references public.profiles(id),
  custom_domain_enabled boolean not null default false,
  brand_color text not null default '#bd7599',
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  status text not null default 'active' check (status in ('active','inactive','departed')),
  joined_at timestamptz not null default now(),
  unique(workspace_id,user_id)
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  unique(workspace_id,name)
);

create table public.department_members (
  department_id uuid not null references public.departments(id) on delete cascade,
  member_id uuid not null references public.workspace_members(id) on delete cascade,
  primary key(department_id,member_id)
);

create table public.logbook_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  subject_member_id uuid references public.workspace_members(id) on delete set null,
  actor_user_id uuid references public.profiles(id) on delete set null,
  entry_type text not null,
  title text not null,
  details text,
  created_at timestamptz not null default now()
);

create table public.inactivity_notices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  member_id uuid not null references public.workspace_members(id) on delete cascade,
  reason text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','approved','denied')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null check (provider in ('discord','roblox')),
  external_id text not null,
  display_name text,
  enabled boolean not null default true,
  -- Store OAuth tokens in a dedicated encrypted secret store, never in this table.
  created_at timestamptz not null default now(),
  unique(workspace_id,provider,external_id)
);

create index on public.workspace_members(workspace_id);
create index on public.departments(workspace_id);
create index on public.logbook_entries(workspace_id,created_at desc);
create index on public.inactivity_notices(workspace_id,status);

-- Enable RLS on every tenant-owned table.
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.departments enable row level security;
alter table public.department_members enable row level security;
alter table public.logbook_entries enable row level security;
alter table public.inactivity_notices enable row level security;
alter table public.integrations enable row level security;

-- Initial self-profile policies. Tenant policies are added in migration 0002.
create policy "Users can read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
