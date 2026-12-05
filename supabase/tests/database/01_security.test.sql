begin;
create extension if not exists pgtap with schema extensions;
select plan(44);

-- ---------- fixtures (run as postgres) ----------
create or replace function pg_temp.mk_user(p_id uuid, p_email text) returns void language sql as $$
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, raw_user_meta_data, created_at, updated_at)
  values (p_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', p_email, '',
          jsonb_build_object('full_name', split_part(p_email, '@', 1)), now(), now());
$$;
create or replace function pg_temp.act_as(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;
create or replace function pg_temp.act_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
end $$;

select pg_temp.mk_user('11111111-1111-1111-1111-111111111111', 'student.a@example.com');
select pg_temp.mk_user('22222222-2222-2222-2222-222222222222', 'student.b@example.com');
select pg_temp.mk_user('33333333-3333-3333-3333-333333333333', 'admin@example.com');
select pg_temp.mk_user('44444444-4444-4444-4444-444444444444', 'director@example.com');
insert into public.user_roles (user_id, role) values
  ('33333333-3333-3333-3333-333333333333', 'admin'),
  ('44444444-4444-4444-4444-444444444444', 'super_admin');

insert into public.qualifications (id, slug, name, status) values ('a0000000-0000-0000-0000-000000000001', 'test-qual', 'Test qualification', 'published');
insert into public.exam_levels (id, qualification_id, slug, name, status) values ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'test-level', 'Test level', 'published');
insert into public.subjects (id, exam_level_id, slug, name, status) values ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002', 'test-subject', 'Test subject', 'published');
insert into public.courses (id, subject_id, slug, title, status, price_minor, access_days, syllabus_version, technical_ref_date, last_review_on, next_review_on) values
  ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'published-course', 'Published course', 'published', 150000, 365, 'T', '2026-01-01', '2026-01-02', '2027-01-02'),
  ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'draft-course', 'Draft course', 'draft', 0, null, null, null, null, null);
insert into public.modules (id, course_id, title, position, status) values ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Module 1', 1, 'published');
insert into public.lessons (id, module_id, title, position) values
  ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'Lesson 1', 1),
  ('e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001', 'Lesson 2', 2);
insert into public.selar_products (id, selar_product_code, checkout_url, course_id, expected_amount_minor) values
  ('f0000000-0000-0000-0000-000000000001', 'TESTCODE', 'https://selar.com/test', 'c0000000-0000-0000-0000-000000000001', 150000);
insert into public.payments (id, selar_transaction_ref, selar_product_id, user_id, buyer_email, amount_minor, currency, status, match_status) values
  ('b0000000-0000-0000-0000-000000000001', 'TX-B-1', 'f0000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'student.b@example.com', 150000, 'ZMW', 'confirmed', 'matched');
insert into public.enrolments (user_id, course_id, source, payment_id) values
  ('22222222-2222-2222-2222-222222222222', 'c0000000-0000-0000-0000-000000000001', 'paid', 'b0000000-0000-0000-0000-000000000001');

-- ---------- anonymous visitor ----------
select pg_temp.act_anon();
select is((select count(*) from public.courses where subject_id = 'a0000000-0000-0000-0000-000000000003')::int, 1, 'anon sees only published courses');
select is((select count(*) from public.lessons where module_id = 'd0000000-0000-0000-0000-000000000001')::int, 0, 'anon sees no draft lessons');
select is((select count(*) from public.selar_products where selar_product_code = 'TESTCODE')::int, 1, 'anon sees active checkout links');
select throws_ok($$select * from public.payments$$, '42501', null, 'anon cannot read payments');
select throws_ok($$select * from public.enrolments$$, '42501', null, 'anon cannot read enrolments');
select throws_ok($$select * from public.profiles$$, '42501', null, 'anon cannot read profiles');
reset role;

-- ---------- student A (no purchase) ----------
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select is((select count(*) from public.profiles)::int, 1, 'student sees only own profile');
select is((select count(*) from public.payments)::int, 0, 'student A cannot see student B payment');
select is((select count(*) from public.enrolments)::int, 0, 'student A cannot see student B enrolment');
select is((select count(*) from public.user_roles)::int, 1, 'student sees only own role');
select is((select count(*) from public.audit_logs)::int, 0, 'student cannot read audit log');
select is((select count(*) from public.courses where subject_id = 'a0000000-0000-0000-0000-000000000003')::int, 1, 'student sees only published courses');
select is((select count(*) from public.answer_options)::int, 0, 'student cannot read answer keys');
select is((select count(*) from public.lesson_reviews)::int, 0, 'student cannot read AQM reviews');
select is((select count(*) from public.video_assets)::int, 0, 'student cannot read video asset ids');
select ok(not public.can_access_course('c0000000-0000-0000-0000-000000000001'), 'student A has no course access');

select lives_ok($$update public.profiles set full_name = 'Student A' where id = '11111111-1111-1111-1111-111111111111'$$, 'student can edit own name');
select throws_ok($$update public.profiles set status = 'active' where id = '11111111-1111-1111-1111-111111111111'$$, '42501', null, 'student cannot change own account status');
update public.profiles set full_name = 'hijack' where id = '22222222-2222-2222-2222-222222222222';
reset role;
select isnt((select full_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 'hijack', 'student cannot edit another profile');
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');

select throws_ok($$insert into public.enrolments (user_id, course_id, source, payment_id) values ('11111111-1111-1111-1111-111111111111', 'c0000000-0000-0000-0000-000000000001', 'paid', 'b0000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'student cannot create an enrolment');
select throws_ok($$insert into public.payments (selar_transaction_ref, buyer_email, amount_minor, currency, status) values ('FAKE', 'x@example.com', 1, 'ZMW', 'confirmed')$$,
  '42501', null, 'student cannot record a payment');
select throws_ok($$insert into public.user_roles (user_id, role, granted_by) values ('11111111-1111-1111-1111-111111111111', 'admin', '11111111-1111-1111-1111-111111111111')$$,
  '42501', null, 'student cannot make themselves admin');
select throws_ok($$select public.has_course_access('22222222-2222-2222-2222-222222222222', 'c0000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'student cannot probe another user''s access');
select throws_ok($$select public.grant_course_access('11111111-1111-1111-1111-111111111111', 'c0000000-0000-0000-0000-000000000001', 'complimentary', 'free please')$$,
  '42501', null, 'student cannot grant themselves access');
update public.courses set price_minor = 0 where id = 'c0000000-0000-0000-0000-000000000001';
select is((select count(*) from public.courses where price_minor = 0)::int, 0, 'student cannot change prices');
select throws_ok($$select public.record_lesson_progress('e0000000-0000-0000-0000-000000000001', 10)$$, '42501', null, 'no progress without access');
reset role;

-- ---------- student B (paid) ----------
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');
select is((select count(*) from public.payments)::int, 1, 'student B sees own payment');
select ok(public.can_access_course('c0000000-0000-0000-0000-000000000001'), 'student B has access through paid enrolment');
reset role;

-- ---------- AQM publication gate ----------
select throws_ok($$update public.lessons set status = 'published' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'lesson without an approved review cannot be published');

insert into public.lesson_reviews (id, lesson_id, version_label, score_syllabus, score_accuracy, score_depth, score_instruction,
  score_application, score_exam, score_visual, score_audio, production_review_passed) values
  ('aa000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'V1.0', 18, 18, 13, 13, 8, 8, 4, 4, true),  -- 86, passes
  ('aa000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', 'V1.0', 20, 15, 15, 15, 10, 10, 5, 5, true); -- 95 but accuracy < 16

select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
select throws_ok($$update public.lesson_reviews set human_decision = 'approved' where id = 'aa000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'an ordinary admin cannot approve a lesson');
reset role;

select pg_temp.act_as('44444444-4444-4444-4444-444444444444');
select throws_ok($$update public.lesson_reviews set human_decision = 'approved' where id = 'aa000000-0000-0000-0000-000000000002'$$,
  '23514', null, 'a 95/100 review failing a mandatory minimum cannot be approved');
select lives_ok($$update public.lesson_reviews set human_decision = 'approved' where id = 'aa000000-0000-0000-0000-000000000001'$$,
  'Academic Director approves a passing review');
select lives_ok($$update public.lessons set status = 'published' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  'approved lesson can be published');
select throws_ok($$update public.lesson_reviews set score_accuracy = 20 where id = 'aa000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'a decided review is immutable');
select throws_ok($$update public.lessons set version_label = 'V1.1' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '23514', null, 'a new version needs its own approval');
reset role;

-- ---------- admin grants complimentary access ----------
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
select lives_ok($$select public.grant_course_access('11111111-1111-1111-1111-111111111111', 'c0000000-0000-0000-0000-000000000001', 'complimentary', 'Scholarship')$$,
  'admin grants complimentary access');
select throws_ok($$select public.grant_course_access('11111111-1111-1111-1111-111111111111', 'c0000000-0000-0000-0000-000000000002', 'paid', 'x')$$,
  '22023', null, 'admin cannot fabricate paid access');
reset role;
select is((select count(*) from public.entitlement_events e join public.enrolments en on en.id = e.enrolment_id
           where en.user_id = '11111111-1111-1111-1111-111111111111')::int, 1, 'grant is logged as an entitlement event');

select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select ok(public.can_view_lesson('e0000000-0000-0000-0000-000000000001'), 'granted student can view the published lesson');
select ok(not public.can_view_lesson('e0000000-0000-0000-0000-000000000002'), 'nobody but admins can view an unpublished lesson');
reset role;

-- Suspended accounts lose access.
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
select public.set_account_status('11111111-1111-1111-1111-111111111111', 'suspended');
reset role;
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select ok(not public.can_access_course('c0000000-0000-0000-0000-000000000001'), 'suspended student loses access');
reset role;

-- Student directory
select pg_temp.act_as('22222222-2222-2222-2222-222222222222');
select throws_ok($$select * from public.admin_list_users()$$, '42501', null, 'students cannot list users');
reset role;
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
select is((select count(*) from public.admin_list_users('student.b'))::int, 1, 'admin can search users by email');
reset role;

-- AQM s.11.3 currency fields
select throws_ok($$update public.courses set status = 'published' where id = 'c0000000-0000-0000-0000-000000000002'$$,
  '23514', null, 'course cannot be published without syllabus version and review dates');

select * from finish();
rollback;
