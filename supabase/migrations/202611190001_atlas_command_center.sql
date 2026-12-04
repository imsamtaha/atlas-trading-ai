begin;

create table public.atlas_cc_state (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,46}$'),
  revision integer not null default 0 check (revision >= 0),
  payload jsonb not null default '{"bridge":null,"paused":false,"audit":[]}'::jsonb
);

create table public.atlas_cc_members (
  workspace_id text not null references public.atlas_cc_state(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'viewer')),
  primary key (workspace_id, user_id)
);

alter table public.atlas_cc_state enable row level security;
alter table public.atlas_cc_members enable row level security;

revoke all on public.atlas_cc_state, public.atlas_cc_members from public, anon, authenticated;
grant select, update on public.atlas_cc_state to service_role;
grant select on public.atlas_cc_members to authenticated;

create policy atlas_cc_read_own_memberships on public.atlas_cc_members
for select to authenticated
using (user_id = (select auth.uid()));

commit;
