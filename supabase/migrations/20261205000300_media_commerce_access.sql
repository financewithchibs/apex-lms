-- Apex LMS: video metadata, Selar commerce records, enrolments and access checks.
-- Videos are never stored here: only provider identifiers (Deliverable 03).
-- Payments are recorded only from server-side events (Deliverable 04).

-- ---------------------------------------------------------------------------
-- Media
-- ---------------------------------------------------------------------------
create type public.video_status as enum ('uploading', 'processing', 'ready', 'errored', 'revoked');

create table public.video_assets (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'mux' check (provider in ('mux')),
  provider_asset_id text unique,
  provider_upload_id text unique,
  -- Playback ID with a signed / DRM playback policy. Never a public policy.
  playback_id text,
  status public.video_status not null default 'uploading',
  duration_seconds numeric(10, 2),
  drm_enabled boolean not null default true,
  title text not null default '',
  error_message text,
  uploaded_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lesson_videos (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  video_asset_id uuid not null references public.video_assets (id) on delete restrict,
  version_label text not null,
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index lesson_videos_one_current on public.lesson_videos (lesson_id) where is_current;

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  -- Path in the private 'resources' Storage bucket; served via short-lived signed URLs only.
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  downloadable boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index resources_lesson_idx on public.resources (lesson_id);

-- ---------------------------------------------------------------------------
-- Commerce (Selar)
-- ---------------------------------------------------------------------------
create table public.selar_products (
  id uuid primary key default gen_random_uuid(),
  selar_product_code text not null unique,
  checkout_url text not null check (checkout_url ~ '^https://'),
  course_id uuid references public.courses (id) on delete restrict,
  bundle_id uuid references public.bundles (id) on delete restrict,
  expected_amount_minor bigint not null check (expected_amount_minor >= 0),
  currency char(3) not null default 'ZMW',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(course_id, bundle_id) = 1)
);

-- Created when a signed-in student clicks "Buy"; lets a later payment be
-- matched to the account even if the Selar email differs.
create table public.checkout_intents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  selar_product_id uuid not null references public.selar_products (id) on delete restrict,
  reference text not null unique default encode(extensions.gen_random_bytes(9), 'hex'),
  email_at_checkout text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
create index checkout_intents_user_idx on public.checkout_intents (user_id);

create type public.payment_event_status as enum ('received', 'processed', 'rejected', 'duplicate', 'error');

-- Raw inbound events (Zapier relay / future Selar webhook). Idempotency store.
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('zapier_relay', 'selar_webhook', 'manual')),
  external_event_id text not null,
  payload jsonb not null,
  status public.payment_event_status not null default 'received',
  rejection_reason text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (source, external_event_id)
);

create type public.payment_status as enum ('pending', 'confirmed', 'refunded', 'disputed', 'rejected');
create type public.payment_match as enum ('matched', 'unmatched', 'mismatch');

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  selar_transaction_ref text not null unique,
  payment_event_id uuid references public.payment_events (id),
  selar_product_id uuid references public.selar_products (id),
  user_id uuid references auth.users (id),
  buyer_email text not null,
  amount_minor bigint not null check (amount_minor >= 0),
  currency char(3) not null,
  status public.payment_status not null default 'pending',
  match_status public.payment_match not null default 'unmatched',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_user_idx on public.payments (user_id);
create index payments_email_idx on public.payments (lower(buyer_email));

create type public.case_status as enum ('open', 'resolved', 'dismissed');

create table public.reconciliation_cases (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.payments (id),
  payment_event_id uuid references public.payment_events (id),
  reason text not null,
  status public.case_status not null default 'open',
  resolution_note text,
  resolved_by uuid references auth.users (id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reconciliation_open_idx on public.reconciliation_cases (status) where status = 'open';

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------
create type public.enrolment_source as enum ('paid', 'complimentary', 'manual', 'bundle');
create type public.enrolment_status as enum ('active', 'expired', 'revoked', 'suspended');

create table public.enrolments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete restrict,
  source public.enrolment_source not null,
  status public.enrolment_status not null default 'active',
  payment_id uuid references public.payments (id),
  granted_by uuid references auth.users (id),
  reason text,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (source not in ('paid', 'bundle') or payment_id is not null),
  check (source not in ('complimentary', 'manual') or (granted_by is not null and coalesce(reason, '') <> '')),
  check (ends_at is null or ends_at > starts_at)
);
create unique index enrolments_one_active on public.enrolments (user_id, course_id) where status = 'active';
create index enrolments_course_idx on public.enrolments (course_id);

create table public.entitlement_events (
  id bigint generated always as identity primary key,
  enrolment_id uuid not null references public.enrolments (id) on delete cascade,
  event text not null check (event in ('granted', 'extended', 'expired', 'revoked', 'suspended', 'restored')),
  actor_id uuid,
  reason text,
  created_at timestamptz not null default now()
);

-- The single access rule used everywhere (pages, API routes, playback tokens, RLS).
create or replace function public.has_course_access(p_user uuid, p_course uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrolments e
    join public.profiles p on p.id = e.user_id
    where e.user_id = p_user
      and e.course_id = p_course
      and e.status = 'active'
      and e.starts_at <= now()
      and (e.ends_at is null or e.ends_at > now())
      and p.status = 'active'
  );
$$;

-- Lesson-level access: preview lessons of published courses are open to anyone
-- signed in; otherwise the course rule applies. Admins can always preview.
create or replace function public.can_view_lesson(p_lesson uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lessons l
    join public.modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    where l.id = p_lesson
      and (
        public.is_admin()
        or (
          l.status = 'published' and m.status = 'published' and c.status = 'published'
          and (
            (l.is_preview and (select auth.uid()) is not null)
            or public.has_course_access((select auth.uid()), c.id)
          )
        )
      )
  );
$$;

create or replace function private.log_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.entitlement_events (enrolment_id, event, actor_id, reason)
    values (new.id, 'granted', (select auth.uid()), new.reason);
  elsif new.status is distinct from old.status then
    insert into public.entitlement_events (enrolment_id, event, actor_id, reason)
    values (
      new.id,
      case new.status when 'active' then 'restored' when 'expired' then 'expired'
                      when 'revoked' then 'revoked' else 'suspended' end,
      (select auth.uid()), new.reason
    );
  elsif new.ends_at is distinct from old.ends_at then
    insert into public.entitlement_events (enrolment_id, event, actor_id, reason)
    values (new.id, 'extended', (select auth.uid()), new.reason);
  end if;
  return new;
end;
$$;

create trigger enrolments_entitlement_log after insert or update on public.enrolments
  for each row execute function private.log_entitlement();

-- Admin: grant complimentary or manual access (Deliverable 04 Option C fallback).
create or replace function public.grant_course_access(
  p_user uuid,
  p_course uuid,
  p_source public.enrolment_source,
  p_reason text,
  p_days int default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_days int;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can grant access' using errcode = '42501';
  end if;
  if p_source not in ('complimentary', 'manual') then
    raise exception 'Paid access is granted only by verified payment processing' using errcode = '22023';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'A reason is required' using errcode = '22023';
  end if;
  select coalesce(p_days, c.access_days) into v_days from public.courses c where c.id = p_course;
  if not found then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;
  insert into public.enrolments (user_id, course_id, source, granted_by, reason, ends_at)
  values (p_user, p_course, p_source, (select auth.uid()), p_reason,
          case when v_days is null then null else now() + make_interval(days => v_days) end)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.revoke_enrolment(p_enrolment uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators can revoke access' using errcode = '42501';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'A reason is required' using errcode = '22023';
  end if;
  update public.enrolments set status = 'revoked', reason = p_reason where id = p_enrolment;
  if not found then
    raise exception 'Enrolment not found' using errcode = 'P0002';
  end if;
end;
$$;

-- updated_at + audit
create trigger video_assets_updated_at before update on public.video_assets for each row execute function private.set_updated_at();
create trigger selar_products_updated_at before update on public.selar_products for each row execute function private.set_updated_at();
create trigger payments_updated_at before update on public.payments for each row execute function private.set_updated_at();
create trigger reconciliation_updated_at before update on public.reconciliation_cases for each row execute function private.set_updated_at();
create trigger enrolments_updated_at before update on public.enrolments for each row execute function private.set_updated_at();

create trigger audit_payments after insert or update or delete on public.payments for each row execute function private.audit_row();
create trigger audit_enrolments after insert or update or delete on public.enrolments for each row execute function private.audit_row();
create trigger audit_selar_products after insert or update or delete on public.selar_products for each row execute function private.audit_row();
create trigger audit_reconciliation after insert or update or delete on public.reconciliation_cases for each row execute function private.audit_row();
