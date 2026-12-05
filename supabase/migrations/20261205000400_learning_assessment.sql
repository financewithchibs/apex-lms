-- Apex LMS: progress tracking and assessments.
-- Correct answers are never readable by students: questions and options are
-- served through get_assessment_paper() and graded by submit_assessment_attempt().

-- ---------------------------------------------------------------------------
-- Progress
-- ---------------------------------------------------------------------------
create table public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  position_seconds int not null default 0 check (position_seconds >= 0),
  watched_seconds int not null default 0 check (watched_seconds >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Students record progress only through this function (no direct writes).
create or replace function public.record_lesson_progress(
  p_lesson uuid,
  p_position_seconds int,
  p_completed boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pos int := greatest(0, least(coalesce(p_position_seconds, 0), 86400));
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if not public.can_view_lesson(p_lesson) then
    raise exception 'No access to this lesson' using errcode = '42501';
  end if;
  insert into public.lesson_progress as lp (user_id, lesson_id, position_seconds, watched_seconds, completed_at)
  values (v_uid, p_lesson, v_pos, v_pos, case when p_completed then now() end)
  on conflict (user_id, lesson_id) do update
    set position_seconds = excluded.position_seconds,
        watched_seconds = greatest(lp.watched_seconds, excluded.watched_seconds),
        completed_at = coalesce(lp.completed_at, excluded.completed_at),
        updated_at = now();
end;
$$;

-- Per-course progress for the signed-in user (RLS on the base tables applies).
create view public.my_course_progress
with (security_invoker = true)
as
select
  m.course_id,
  count(l.id) filter (where l.status = 'published') as total_lessons,
  count(lp.completed_at) filter (where l.status = 'published') as completed_lessons,
  max(lp.updated_at) as last_activity_at
from public.modules m
join public.lessons l on l.module_id = m.id
left join public.lesson_progress lp
  on lp.lesson_id = l.id and lp.user_id = (select auth.uid())
where m.status = 'published'
group by m.course_id;

-- ---------------------------------------------------------------------------
-- Assessments
-- ---------------------------------------------------------------------------
create type public.question_type as enum ('single_choice', 'multiple_choice', 'true_false');

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  module_id uuid references public.modules (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  instructions text not null default '',
  pass_mark_percent smallint not null default 50 check (pass_mark_percent between 0 and 100),
  time_limit_minutes int check (time_limit_minutes is null or time_limit_minutes > 0),
  max_attempts int check (max_attempts is null or max_attempts > 0),
  shuffle_questions boolean not null default false,
  show_answers_after_submit boolean not null default true,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index assessments_course_idx on public.assessments (course_id);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  type public.question_type not null default 'single_choice',
  prompt text not null check (char_length(prompt) between 1 and 4000),
  explanation text not null default '',
  marks smallint not null default 1 check (marks > 0),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_assessment_idx on public.questions (assessment_id, position);

create table public.answer_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 1000),
  is_correct boolean not null default false,
  position int not null default 0
);
create index answer_options_question_idx on public.answer_options (question_id, position);

create type public.attempt_status as enum ('in_progress', 'submitted', 'expired');

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status public.attempt_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score_marks int,
  max_marks int,
  score_percent numeric(5, 2),
  passed boolean
);
create index attempts_user_idx on public.assessment_attempts (user_id, assessment_id);

create table public.attempt_responses (
  attempt_id uuid not null references public.assessment_attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  selected_option_ids uuid[] not null default '{}',
  is_correct boolean,
  marks_awarded smallint,
  primary key (attempt_id, question_id)
);

create or replace function private.assessment_accessible(p_assessment uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.assessments a
    join public.courses c on c.id = a.course_id
    where a.id = p_assessment
      and a.status = 'published' and c.status = 'published'
      and public.has_course_access((select auth.uid()), a.course_id)
  );
$$;

-- Start an attempt (enforces access and the attempt limit).
create or replace function public.start_assessment_attempt(p_assessment uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_max int;
  v_used int;
  v_id uuid;
begin
  if v_uid is null or not private.assessment_accessible(p_assessment) then
    raise exception 'No access to this assessment' using errcode = '42501';
  end if;
  select id into v_id from public.assessment_attempts
   where assessment_id = p_assessment and user_id = v_uid and status = 'in_progress'
   limit 1;
  if v_id is not null then
    return v_id;
  end if;
  select max_attempts into v_max from public.assessments where id = p_assessment;
  select count(*) into v_used from public.assessment_attempts
   where assessment_id = p_assessment and user_id = v_uid;
  if v_max is not null and v_used >= v_max then
    raise exception 'No attempts remaining' using errcode = '22023';
  end if;
  insert into public.assessment_attempts (assessment_id, user_id)
  values (p_assessment, v_uid) returning id into v_id;
  return v_id;
end;
$$;

-- The paper without correct answers.
create or replace function public.get_assessment_paper(p_attempt uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_assessment uuid;
begin
  select a.assessment_id into v_assessment from public.assessment_attempts a
   where a.id = p_attempt and a.user_id = (select auth.uid());
  if v_assessment is null or not private.assessment_accessible(v_assessment) then
    raise exception 'No access to this attempt' using errcode = '42501';
  end if;
  return (
    select jsonb_agg(jsonb_build_object(
      'id', q.id, 'type', q.type, 'prompt', q.prompt, 'marks', q.marks,
      'options', (
        select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.position), '[]'::jsonb)
        from public.answer_options o where o.question_id = q.id
      )
    ) order by q.position)
    from public.questions q where q.assessment_id = v_assessment
  );
end;
$$;

-- Grade server-side. p_answers: {"<question_id>": ["<option_id>", ...], ...}
create or replace function public.submit_assessment_attempt(p_attempt uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.assessment_attempts;
  v_assessment public.assessments;
  v_score int;
  v_max int;
  v_pct numeric(5, 2);
begin
  select * into v_attempt from public.assessment_attempts
   where id = p_attempt and user_id = (select auth.uid()) for update;
  if v_attempt.id is null or not private.assessment_accessible(v_attempt.assessment_id) then
    raise exception 'No access to this attempt' using errcode = '42501';
  end if;
  if v_attempt.status <> 'in_progress' then
    raise exception 'Attempt already submitted' using errcode = '22023';
  end if;
  select * into v_assessment from public.assessments where id = v_attempt.assessment_id;

  insert into public.attempt_responses (attempt_id, question_id, selected_option_ids, is_correct, marks_awarded)
  select
    p_attempt,
    q.id,
    sel.ids,
    graded.ok,
    case when graded.ok then q.marks else 0 end
  from public.questions q
  cross join lateral (
    select coalesce(array(
      select (x)::uuid from jsonb_array_elements_text(
        case when jsonb_typeof(p_answers -> q.id::text) = 'array' then p_answers -> q.id::text else '[]'::jsonb end
      ) x
      where exists (select 1 from public.answer_options o where o.question_id = q.id and o.id::text = x)
    ), '{}') as ids
  ) sel
  cross join lateral (
    select cardinality(sel.ids) > 0 and (
      select coalesce(array_agg(o.id order by o.id), '{}') from public.answer_options o
      where o.question_id = q.id and o.is_correct
    ) = (select coalesce(array_agg(i order by i), '{}') from unnest(sel.ids) i) as ok
  ) graded
  where q.assessment_id = v_attempt.assessment_id;

  select coalesce(sum(r.marks_awarded), 0), coalesce(sum(q.marks), 0)
    into v_score, v_max
  from public.questions q
  left join public.attempt_responses r on r.question_id = q.id and r.attempt_id = p_attempt
  where q.assessment_id = v_attempt.assessment_id;

  v_pct := case when v_max = 0 then 0 else round(100.0 * v_score / v_max, 2) end;

  update public.assessment_attempts
     set status = case when v_assessment.time_limit_minutes is not null
                        and now() > started_at + make_interval(mins => v_assessment.time_limit_minutes) + interval '2 minutes'
                       then 'expired'::public.attempt_status else 'submitted'::public.attempt_status end,
         submitted_at = now(),
         score_marks = v_score,
         max_marks = v_max,
         score_percent = v_pct,
         passed = v_pct >= v_assessment.pass_mark_percent
   where id = p_attempt;

  return jsonb_build_object('score', v_score, 'max', v_max, 'percent', v_pct,
                            'passed', v_pct >= v_assessment.pass_mark_percent);
end;
$$;

-- Review after submission (answers revealed only if the assessment allows it).
create or replace function public.get_attempt_review(p_attempt uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_attempt public.assessment_attempts;
  v_show boolean;
begin
  select * into v_attempt from public.assessment_attempts
   where id = p_attempt and user_id = (select auth.uid());
  if v_attempt.id is null or v_attempt.status = 'in_progress' then
    raise exception 'No submitted attempt' using errcode = '42501';
  end if;
  select show_answers_after_submit into v_show from public.assessments where id = v_attempt.assessment_id;
  return (
    select jsonb_agg(jsonb_build_object(
      'question_id', q.id, 'prompt', q.prompt, 'marks', q.marks,
      'selected', coalesce(to_jsonb(r.selected_option_ids), '[]'::jsonb),
      'is_correct', r.is_correct, 'marks_awarded', coalesce(r.marks_awarded, 0),
      'correct', case when v_show then (
          select coalesce(jsonb_agg(o.id), '[]'::jsonb) from public.answer_options o
          where o.question_id = q.id and o.is_correct) end,
      'explanation', case when v_show then q.explanation end
    ) order by q.position)
    from public.questions q
    left join public.attempt_responses r on r.question_id = q.id and r.attempt_id = p_attempt
    where q.assessment_id = v_attempt.assessment_id
  );
end;
$$;

create trigger assessments_updated_at before update on public.assessments for each row execute function private.set_updated_at();
create trigger questions_updated_at before update on public.questions for each row execute function private.set_updated_at();
