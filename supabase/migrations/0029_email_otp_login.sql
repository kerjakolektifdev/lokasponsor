create table public.login_email_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  email text not null,
  code_hash text not null,
  session_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint login_email_challenges_attempts_positive check (attempts >= 0)
);

create index login_email_challenges_user_created
  on public.login_email_challenges(user_id, created_at desc);
create index login_email_challenges_session
  on public.login_email_challenges(session_hash, created_at desc);

alter table public.login_email_challenges enable row level security;
alter table public.login_email_challenges force row level security;
revoke all on public.login_email_challenges from anon, authenticated;
grant select, insert, update, delete on public.login_email_challenges to service_role;
create policy login_email_challenges_service_only
  on public.login_email_challenges
  for all to service_role
  using (true)
  with check (true);
