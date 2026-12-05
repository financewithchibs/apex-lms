-- Apex LMS: playback sessions, security monitoring and site content.

create type public.playback_status as enum ('active', 'ended', 'revoked');

-- One row per playback grant; used to cap concurrent streams (Deliverable 06).
create table public.playback_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  video_asset_id uuid not null references public.video_assets (id) on delete cascade,
  status public.playback_status not null default 'active',
  ip_hash text,
  user_agent text,
  started_at timestamptz not null default now(),
  last_heartbeat_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ended_at timestamptz
);
create index playback_active_idx on public.playback_sessions (user_id, last_heartbeat_at) where status = 'active';

create table public.login_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  event text not null check (event in ('login', 'logout', 'failed_login', 'password_reset')),
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index login_events_user_idx on public.login_events (user_id, created_at desc);

create type public.flag_severity as enum ('low', 'medium', 'high');

create table public.security_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  kind text not null,
  severity public.flag_severity not null default 'low',
  details jsonb not null default '{}'::jsonb,
  status public.case_status not null default 'open',
  resolved_by uuid references auth.users (id),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index security_flags_open_idx on public.security_flags (status, created_at desc);

-- ---------------------------------------------------------------------------
-- Platform content (editable in the admin portal, never hardcoded)
-- ---------------------------------------------------------------------------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '',
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  position int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keyed blocks of public site copy (home hero, about, legal pages, contact).
create table public.site_content (
  key text primary key check (key ~ '^[a-z0-9_.]+$'),
  title text not null default '',
  body text not null default '',
  status public.content_status not null default 'draft',
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

-- Operational settings. Never secrets: those live in environment variables.
create table public.settings (
  key text primary key check (key ~ '^[a-z0-9_.]+$'),
  value jsonb not null,
  description text not null default '',
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);

create trigger announcements_updated_at before update on public.announcements for each row execute function private.set_updated_at();
create trigger faqs_updated_at before update on public.faqs for each row execute function private.set_updated_at();
create trigger site_content_updated_at before update on public.site_content for each row execute function private.set_updated_at();
create trigger settings_updated_at before update on public.settings for each row execute function private.set_updated_at();
create trigger audit_settings after insert or update or delete on public.settings for each row execute function private.audit_row();
create trigger audit_site_content after insert or update or delete on public.site_content for each row execute function private.audit_row();

insert into public.settings (key, value, description) values
  ('playback.max_concurrent_streams', '2', 'Maximum simultaneous video streams per student (pending owner decision 7).'),
  ('playback.token_ttl_seconds', '900', 'Lifetime of signed playback tokens.'),
  ('playback.heartbeat_seconds', '60', 'Player heartbeat interval.'),
  ('watermark.move_min_seconds', '20', 'Minimum seconds between watermark moves.'),
  ('watermark.move_max_seconds', '45', 'Maximum seconds between watermark moves.');
