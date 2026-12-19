-- Tenant isolation helpers and baseline policies.
-- Membership is the source of access; never trust a workspace ID supplied by the browser.
create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (
  select 1 from public.workspace_members wm
  where wm.workspace_id = target_workspace and wm.user_id = auth.uid()
    and wm.status = 'active'
); $$;

create or replace function public.is_workspace_owner(target_workspace uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (
  select 1 from public.workspaces w
  where w.id = target_workspace and w.owner_id = auth.uid()
); $$;

create policy "Members can view their workspaces" on public.workspaces
for select using (public.is_workspace_member(id) or owner_id = auth.uid());
create policy "Owners can create workspaces" on public.workspaces
for insert with check (owner_id = auth.uid());
create policy "Owners can update workspaces" on public.workspaces
for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "Members can view workspace staff" on public.workspace_members
for select using (public.is_workspace_member(workspace_id) or user_id = auth.uid());
create policy "Owners manage workspace staff" on public.workspace_members
for all using (public.is_workspace_owner(workspace_id)) with check (public.is_workspace_owner(workspace_id));

create policy "Members view departments" on public.departments
for select using (public.is_workspace_member(workspace_id));
create policy "Owners manage departments" on public.departments
for all using (public.is_workspace_owner(workspace_id)) with check (public.is_workspace_owner(workspace_id));

create policy "Members view department assignments" on public.department_members
for select using (exists (
  select 1 from public.departments d where d.id = department_id and public.is_workspace_member(d.workspace_id)
));
create policy "Owners manage department assignments" on public.department_members
for all using (exists (
  select 1 from public.departments d where d.id = department_id and public.is_workspace_owner(d.workspace_id)
)) with check (exists (
  select 1 from public.departments d where d.id = department_id and public.is_workspace_owner(d.workspace_id)
));

create policy "Members view logbooks" on public.logbook_entries
for select using (public.is_workspace_member(workspace_id));
create policy "Members create logbooks" on public.logbook_entries
for insert with check (public.is_workspace_member(workspace_id) and actor_user_id = auth.uid());
create policy "Owners manage logbooks" on public.logbook_entries
for all using (public.is_workspace_owner(workspace_id)) with check (public.is_workspace_owner(workspace_id));

create policy "Members view inactivity notices" on public.inactivity_notices
for select using (public.is_workspace_member(workspace_id));
create policy "Members submit inactivity notices" on public.inactivity_notices
for insert with check (public.is_workspace_member(workspace_id));
create policy "Owners review inactivity notices" on public.inactivity_notices
for update using (public.is_workspace_owner(workspace_id)) with check (public.is_workspace_owner(workspace_id));

create policy "Owners manage integrations" on public.integrations
for all using (public.is_workspace_owner(workspace_id)) with check (public.is_workspace_owner(workspace_id));
create policy "Members view integrations" on public.integrations
for select using (public.is_workspace_member(workspace_id));
