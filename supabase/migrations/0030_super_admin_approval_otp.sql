create table public.super_admin_approval_challenges (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null,
  target_user_id uuid not null,
  session_hash text not null,
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint super_admin_approval_challenges_attempts_nonnegative check (attempts >= 0)
);

create index super_admin_approval_challenges_actor_created
  on public.super_admin_approval_challenges(actor_id, created_at desc);
create index super_admin_approval_challenges_target_created
  on public.super_admin_approval_challenges(target_user_id, created_at desc);

alter table public.super_admin_approval_challenges enable row level security;
alter table public.super_admin_approval_challenges force row level security;
revoke all on public.super_admin_approval_challenges from anon, authenticated;
grant select, insert, update, delete on public.super_admin_approval_challenges to service_role;
create policy super_admin_approval_challenges_service_only
  on public.super_admin_approval_challenges
  for all to service_role
  using (true)
  with check (true);
