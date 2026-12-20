-- First-login account plan selection.
-- Free can be selected by the signed-in user. Premium is reserved for a trusted
-- billing webhook/service-role process after payment is verified.

alter table public.profiles
  add column if not exists account_plan text,
  add column if not exists billing_interval text,
  add column if not exists subscription_status text not null default 'unselected',
  add column if not exists plan_selected_at timestamptz;

alter table public.profiles
  drop constraint if exists profiles_account_plan_check,
  add constraint profiles_account_plan_check
    check (account_plan is null or account_plan in ('free', 'premium')),
  drop constraint if exists profiles_billing_interval_check,
  add constraint profiles_billing_interval_check
    check (billing_interval is null or billing_interval in ('monthly', 'yearly')),
  drop constraint if exists profiles_subscription_status_check,
  add constraint profiles_subscription_status_check
    check (subscription_status in ('unselected', 'free', 'pending', 'active', 'past_due', 'canceled'));

-- Ensure profiles exist for accounts created before this migration.
insert into public.profiles (id, discord_user_id, display_name, avatar_url)
select
  u.id,
  u.raw_user_meta_data ->> 'provider_id',
  coalesce(
    u.raw_user_meta_data ->> 'full_name',
    u.raw_user_meta_data ->> 'name',
    u.raw_user_meta_data ->> 'global_name'
  ),
  u.raw_user_meta_data ->> 'avatar_url'
from auth.users u
on conflict (id) do nothing;

-- Keep subscription fields protected from client-side upgrades or tampering.
create or replace function public.protect_account_plan_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if not (
      old.account_plan is null
      and new.account_plan = 'free'
      and new.billing_interval is null
      and new.subscription_status = 'free'
      and new.plan_selected_at is not null
    ) and (
      new.account_plan is distinct from old.account_plan
      or new.billing_interval is distinct from old.billing_interval
      or new.subscription_status is distinct from old.subscription_status
      or new.plan_selected_at is distinct from old.plan_selected_at
    ) then
      raise exception 'Account plan and subscription fields can only be changed by the billing system.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_account_plan_fields on public.profiles;
create trigger protect_account_plan_fields
before update on public.profiles
for each row execute function public.protect_account_plan_fields();

create or replace function public.select_free_account_plan()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  changed_rows integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  update public.profiles
  set account_plan = 'free',
      billing_interval = null,
      subscription_status = 'free',
      plan_selected_at = now()
  where id = auth.uid()
    and account_plan is null;

  get diagnostics changed_rows = row_count;

  if changed_rows = 1 then
    return true;
  end if;

  return exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and account_plan = 'free'
  );
end;
$$;

revoke all on function public.select_free_account_plan() from public;
grant execute on function public.select_free_account_plan() to authenticated;

-- Keep profile creation automatic for future Discord sign-ins.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, discord_user_id, display_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'provider_id',
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      new.raw_user_meta_data ->> 'global_name'
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
