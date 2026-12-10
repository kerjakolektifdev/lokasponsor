create table public.development_logs (
  id uuid primary key default gen_random_uuid(),
  log_type text not null check (log_type in ('release', 'commit', 'manual')),
  source text not null check (source in ('history', 'github', 'manual')),
  version text not null check (version ~ '^v0\.[0-9]+$'),
  category text not null check (category in ('dev_update', 'deletion', 'feature', 'bugfix', 'error', 'security')),
  title text not null check (length(title) between 1 and 180),
  summary text not null check (length(summary) between 1 and 2000),
  details jsonb not null default '{}'::jsonb,
  commit_sha text unique,
  commit_message text,
  commit_url text,
  author text,
  changed_files jsonb not null default '[]'::jsonb,
  committed_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);

create index development_logs_created_at on public.development_logs(created_at desc);
create index development_logs_version_created on public.development_logs(version, created_at desc);
create unique index development_logs_release_version on public.development_logs(version) where log_type = 'release';
alter table public.development_logs enable row level security;
alter table public.development_logs force row level security;
revoke all on public.development_logs from anon, authenticated;
grant select, insert, update, delete on public.development_logs to service_role;
create policy development_logs_service_only on public.development_logs
  for all to service_role using (true) with check (true);
create trigger development_logs_append_only
  before update or delete on public.development_logs
  for each row execute procedure public.block_audit_mutation();

create table public.security_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('login_success', 'login_failed', 'login_anomaly')),
  severity text not null check (severity in ('info', 'warning', 'high')),
  user_id uuid,
  ip_hash text,
  device_hash text,
  subject_hash text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index security_events_created_at on public.security_events(created_at desc);
create index security_events_type_created on public.security_events(event_type, created_at desc);
create index security_events_subject_created on public.security_events(subject_hash, created_at desc);
create index security_events_user_created on public.security_events(user_id, created_at desc);
alter table public.security_events enable row level security;
alter table public.security_events force row level security;
revoke all on public.security_events from anon, authenticated;
grant select, insert, update, delete on public.security_events to service_role;
create policy security_events_service_only on public.security_events
  for all to service_role using (true) with check (true);
create trigger security_events_append_only
  before update or delete on public.security_events
  for each row execute procedure public.block_audit_mutation();

insert into public.development_logs (
  log_type, source, version, category, title, summary, details, created_at
) values (
  'release',
  'history',
  'v0.1',
  'dev_update',
  'v0.1 — Earliest recorded baseline',
  'Reconstructed from the earliest commit available in Git (8c4e33f). This is a repository-history baseline, not a confirmed release tag; earlier release history is unavailable.',
  jsonb_build_object(
    'history_reconstruction', true,
    'start_after_commit_sha', null,
    'baseline_commit_sha', '8c4e33f5aa63c2eafb20b40b02d9d406fdd6bfe2'
  ),
  '2026-12-08T15:49:36+07:00'
), (
  'release',
  'history',
  'v0.2',
  'dev_update',
  'v0.2 — Deployment and CI updates',
  'Reconstructed from later recorded commits: non-secret CI Supabase placeholders, a daily Vercel Hobby worker schedule, and a README update. No Git release tags existed, so this version grouping is provisional.',
  jsonb_build_object(
    'history_reconstruction', true,
    'start_after_commit_sha', '8c4e33f5aa63c2eafb20b40b02d9d406fdd6bfe2'
  ),
  '2026-12-08T19:21:25+07:00'
);
