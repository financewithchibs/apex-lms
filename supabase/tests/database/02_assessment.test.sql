begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, raw_user_meta_data, created_at, updated_at) values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'learner@example.com', '', '{}', now(), now()),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff@example.com', '', '{}', now(), now());
insert into public.user_roles (user_id, role) values ('33333333-3333-3333-3333-333333333333', 'admin');
insert into public.qualifications (id, slug, name, status) values ('a0000000-0000-0000-0000-000000000001', 'q', 'Q', 'published');
insert into public.exam_levels (id, qualification_id, slug, name, status) values ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'l', 'L', 'published');
insert into public.subjects (id, exam_level_id, slug, name, status) values ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002', 's', 'S', 'published');
insert into public.courses (id, subject_id, slug, title, status, syllabus_version, technical_ref_date, last_review_on, next_review_on) values ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'c', 'C', 'published', 'T', '2026-01-01', '2026-01-02', '2027-01-02');
insert into public.assessments (id, course_id, title, pass_mark_percent, max_attempts, status) values
  ('ab000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Quiz', 50, 1, 'published');
insert into public.questions (id, assessment_id, type, prompt, marks, position) values
  ('ac000000-0000-0000-0000-000000000001', 'ab000000-0000-0000-0000-000000000001', 'single_choice', 'Q1', 2, 1),
  ('ac000000-0000-0000-0000-000000000002', 'ab000000-0000-0000-0000-000000000001', 'multiple_choice', 'Q2', 2, 2);
insert into public.answer_options (id, question_id, label, is_correct) values
  ('ad000000-0000-0000-0000-000000000001', 'ac000000-0000-0000-0000-000000000001', 'right', true),
  ('ad000000-0000-0000-0000-000000000002', 'ac000000-0000-0000-0000-000000000001', 'wrong', false),
  ('ad000000-0000-0000-0000-000000000003', 'ac000000-0000-0000-0000-000000000002', 'a', true),
  ('ad000000-0000-0000-0000-000000000004', 'ac000000-0000-0000-0000-000000000002', 'b', true),
  ('ad000000-0000-0000-0000-000000000005', 'ac000000-0000-0000-0000-000000000002', 'c', false);

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.start_assessment_attempt('ab000000-0000-0000-0000-000000000001')$$, '42501', null, 'no attempt without course access');
reset role;

select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
set local role authenticated;
select public.grant_course_access('11111111-1111-1111-1111-111111111111', 'c0000000-0000-0000-0000-000000000001', 'manual', 'Test');
reset role;

select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;
create temp table t(id uuid) on commit drop;
grant all on t to authenticated;
insert into t select public.start_assessment_attempt('ab000000-0000-0000-0000-000000000001');
select ok((select public.get_assessment_paper(id)::text from t) not like '%is_correct%', 'paper hides the answer key');
select is((select jsonb_array_length(public.get_assessment_paper(id)) from t), 2, 'paper lists both questions');
select is((select count(*) from public.attempt_responses)::int, 0, 'no responses visible while in progress');
-- Q1 right (2 marks); Q2 only one of two correct options (0 marks) => 50%
select is(
  (select public.submit_assessment_attempt(id, '{"ac000000-0000-0000-0000-000000000001":["ad000000-0000-0000-0000-000000000001"],"ac000000-0000-0000-0000-000000000002":["ad000000-0000-0000-0000-000000000003"]}') from t),
  '{"max": 4, "score": 2, "passed": true, "percent": 50.00}'::jsonb, 'graded server-side, partial multi-select earns nothing');
select throws_ok($$select public.submit_assessment_attempt((select id from t), '{}')$$, '22023', null, 'cannot resubmit');
select throws_ok($$select public.start_assessment_attempt('ab000000-0000-0000-0000-000000000001')$$, '22023', null, 'attempt limit enforced');
select is((select count(*) from public.attempt_responses)::int, 2, 'own responses visible after submit');
select is((select jsonb_array_length(public.get_attempt_review(id)) from t), 2, 'review available after submit');
reset role;

select * from finish();
rollback;
