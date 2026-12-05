-- Apex LMS: academic hierarchy and AQM publication gate
-- Qualification -> Examination level -> Subject -> Course -> Module -> Lesson (MAIF s.5)

create table public.qualifications (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  sort_order int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exam_levels (
  id uuid primary key default gen_random_uuid(),
  qualification_id uuid not null references public.qualifications (id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  sort_order int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (qualification_id, slug)
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  exam_level_id uuid not null references public.exam_levels (id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  code text check (code is null or char_length(code) <= 20),
  name text not null check (char_length(name) between 1 and 160),
  description text not null default '',
  sort_order int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (exam_level_id, slug)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 160),
  summary text not null default '' check (char_length(summary) <= 300),
  description text not null default '',
  thumbnail_path text,
  outcomes jsonb not null default '[]'::jsonb check (jsonb_typeof(outcomes) = 'array'),
  duration_minutes int check (duration_minutes is null or duration_minutes >= 0),
  price_minor bigint not null default 0 check (price_minor >= 0),
  currency char(3) not null default 'ZMW',
  access_days int check (access_days is null or access_days > 0),
  status public.content_status not null default 'draft',
  syllabus_version text,
  technical_ref_date date,
  last_review_on date,
  next_review_on date,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.courses.access_days is 'Days of access from purchase; null = no expiry.';
comment on column public.courses.syllabus_version is 'AQM s.11.3: applicable syllabus version.';

create table public.course_prerequisites (
  course_id uuid not null references public.courses (id) on delete cascade,
  requires_course_id uuid not null references public.courses (id) on delete cascade,
  primary key (course_id, requires_course_id),
  check (course_id <> requires_course_id)
);

create table public.bundles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  price_minor bigint not null default 0 check (price_minor >= 0),
  currency char(3) not null default 'ZMW',
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.bundle_courses (
  bundle_id uuid not null references public.bundles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete restrict,
  primary key (bundle_id, course_id)
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  position int not null check (position >= 0),
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint modules_course_position_key unique (course_id, position) deferrable initially deferred
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  syllabus_ref text,
  position int not null check (position >= 0),
  is_preview boolean not null default false,
  status public.content_status not null default 'draft',
  version_label text not null default 'V1.0' check (version_label ~ '^V[0-9]+\.[0-9]+$'),
  duration_seconds int check (duration_seconds is null or duration_seconds >= 0),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lessons_module_position_key unique (module_id, position) deferrable initially deferred
);

create index exam_levels_qualification_idx on public.exam_levels (qualification_id);
create index subjects_level_idx on public.subjects (exam_level_id);
create index courses_subject_idx on public.courses (subject_id);
create index courses_status_idx on public.courses (status);
create index modules_course_idx on public.modules (course_id);
create index lessons_module_idx on public.lessons (module_id);

-- ---------------------------------------------------------------------------
-- Academic Quality Manual review records (AQM s.3, s.4, s.9, s.10, App. A/B)
-- ---------------------------------------------------------------------------
create type public.aqm_recommendation as enum ('approve', 'revise', 'reject');
create type public.aqm_decision as enum ('pending', 'approved', 'rejected', 'further_review');

create table public.lesson_reviews (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  version_label text not null check (version_label ~ '^V[0-9]+\.[0-9]+$'),
  syllabus_version text,
  score_syllabus smallint not null check (score_syllabus between 0 and 20),
  score_accuracy smallint not null check (score_accuracy between 0 and 20),
  score_depth smallint not null check (score_depth between 0 and 15),
  score_instruction smallint not null check (score_instruction between 0 and 15),
  score_application smallint not null check (score_application between 0 and 10),
  score_exam smallint not null check (score_exam between 0 and 10),
  score_visual smallint not null check (score_visual between 0 and 5),
  score_audio smallint not null check (score_audio between 0 and 5),
  total smallint generated always as (
    score_syllabus + score_accuracy + score_depth + score_instruction
    + score_application + score_exam + score_visual + score_audio
  ) stored,
  -- Non-negotiable rejection conditions found (AQM s.4.3), as short codes.
  rejection_conditions text[] not null default '{}',
  production_review_passed boolean not null default false,
  critical_defects text not null default '',
  corrective_actions text not null default '',
  ai_recommendation public.aqm_recommendation,
  human_decision public.aqm_decision not null default 'pending',
  reviewer_id uuid references auth.users (id),
  decided_by uuid references auth.users (id),
  decided_at timestamptz,
  reviewed_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lesson_reviews_lesson_idx on public.lesson_reviews (lesson_id, version_label);

-- Appendix B: eligible for approval only at >= 80, every mandatory minimum met,
-- no rejection condition, and production review passed.
create or replace function public.aqm_review_passes(r public.lesson_reviews)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select r.total >= 80
     and r.score_syllabus >= 14
     and r.score_accuracy >= 16
     and r.score_depth >= 10
     and r.score_instruction >= 10
     and r.score_application >= 5
     and r.score_exam >= 5
     and cardinality(r.rejection_conditions) = 0
     and r.production_review_passed;
$$;

-- Approval rules: only a super administrator (Academic Director) may approve,
-- and only a review that passes. Decided reviews are immutable.
create or replace function private.guard_lesson_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.human_decision in ('approved', 'rejected') then
    raise exception 'A decided AQM review cannot be changed; record a new review instead'
      using errcode = '42501';
  end if;
  if new.human_decision = 'approved' then
    if (select auth.uid()) is not null and not public.is_super_admin() then
      raise exception 'Only the Academic Director (super administrator) can approve a lesson'
        using errcode = '42501';
    end if;
    if not public.aqm_review_passes(new) then
      raise exception 'Review does not meet the AQM approval rule (>= 80, mandatory minimums, no rejection conditions, production review passed)'
        using errcode = '23514';
    end if;
    new.decided_by := coalesce(new.decided_by, (select auth.uid()));
    new.decided_at := coalesce(new.decided_at, now());
  elsif new.human_decision = 'rejected' then
    new.decided_by := coalesce(new.decided_by, (select auth.uid()));
    new.decided_at := coalesce(new.decided_at, now());
  end if;
  return new;
end;
$$;

create trigger lesson_reviews_guard before insert or update on public.lesson_reviews
  for each row execute function private.guard_lesson_review();

-- Publication gate: a lesson can be published only when an approved, passing
-- review exists for its current version label (AQM s.9.3: approval does not
-- carry forward to a new version).
create or replace function private.guard_lesson_publication()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'published' and (
       tg_op = 'INSERT'
       or old.status is distinct from 'published'
       or old.version_label is distinct from new.version_label
     ) then
    if not exists (
      select 1 from public.lesson_reviews r
      where r.lesson_id = new.id
        and r.version_label = new.version_label
        and r.human_decision = 'approved'
        and public.aqm_review_passes(r)
    ) then
      raise exception 'Lesson % (%) has no approved AQM review for this version and cannot be published', new.title, new.version_label
        using errcode = '23514';
    end if;
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

create trigger lessons_publication_gate before insert or update on public.lessons
  for each row execute function private.guard_lesson_publication();

create or replace function private.stamp_course_published()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger courses_published_at before insert or update on public.courses
  for each row execute function private.stamp_course_published();

-- updated_at triggers
create trigger qualifications_updated_at before update on public.qualifications for each row execute function private.set_updated_at();
create trigger exam_levels_updated_at before update on public.exam_levels for each row execute function private.set_updated_at();
create trigger subjects_updated_at before update on public.subjects for each row execute function private.set_updated_at();
create trigger courses_updated_at before update on public.courses for each row execute function private.set_updated_at();
create trigger bundles_updated_at before update on public.bundles for each row execute function private.set_updated_at();
create trigger modules_updated_at before update on public.modules for each row execute function private.set_updated_at();
create trigger lessons_updated_at before update on public.lessons for each row execute function private.set_updated_at();
create trigger lesson_reviews_updated_at before update on public.lesson_reviews for each row execute function private.set_updated_at();

-- Audit academic changes
create trigger audit_courses after insert or update or delete on public.courses for each row execute function private.audit_row();
create trigger audit_lessons after insert or update or delete on public.lessons for each row execute function private.audit_row();
create trigger audit_lesson_reviews after insert or update or delete on public.lesson_reviews for each row execute function private.audit_row();
