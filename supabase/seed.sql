-- LOCAL DEVELOPMENT SAMPLE DATA ONLY.
-- Loaded by `supabase db reset` on the local stack. Never pushed to production
-- (`supabase db push` does not run seeds). All names are placeholders, not
-- real academic content; real courses are entered through the admin portal.

insert into public.qualifications (id, slug, name, description, status, sort_order) values
  ('10000000-0000-0000-0000-000000000001', 'sample-qualification', 'Sample Qualification', 'Local sample data.', 'published', 1);
insert into public.exam_levels (id, qualification_id, slug, name, status, sort_order) values
  ('10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'sample-level', 'Sample Level', 'published', 1);
insert into public.subjects (id, exam_level_id, slug, code, name, status, sort_order) values
  ('10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'sample-subject', 'S1', 'Sample Subject', 'published', 1);
insert into public.courses (id, subject_id, slug, title, summary, description, outcomes, price_minor, currency, access_days, status, syllabus_version, technical_ref_date, last_review_on, next_review_on) values
  ('10000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000003', 'sample-course', 'Sample Course',
   'A placeholder course used to test the catalogue locally.', 'This text is sample data for local development.',
   '["Sample outcome one", "Sample outcome two"]', 120000, 'ZMW', 365, 'published', 'Sample 2026', '2026-11-01', '2026-11-15', '2027-11-15'),
  ('10000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000003', 'sample-draft-course', 'Sample Draft Course',
   'Draft: must not appear publicly.', '', '[]', 90000, 'ZMW', 180, 'draft', null, null, null, null);
insert into public.modules (id, course_id, title, position, status) values
  ('10000000-0000-0000-0000-000000000020', '10000000-0000-0000-0000-000000000010', 'Sample Module A', 1, 'published'),
  ('10000000-0000-0000-0000-000000000021', '10000000-0000-0000-0000-000000000010', 'Sample Module B', 2, 'published');
insert into public.lessons (id, module_id, title, position, is_preview, duration_seconds) values
  ('10000000-0000-0000-0000-000000000030', '10000000-0000-0000-0000-000000000020', 'Sample Lesson 1', 1, true, 720),
  ('10000000-0000-0000-0000-000000000031', '10000000-0000-0000-0000-000000000020', 'Sample Lesson 2', 2, false, 1500),
  ('10000000-0000-0000-0000-000000000032', '10000000-0000-0000-0000-000000000021', 'Sample Lesson 3', 1, false, 900),
  ('10000000-0000-0000-0000-000000000033', '10000000-0000-0000-0000-000000000021', 'Sample Draft Lesson', 2, false, 600);
-- Approved passing reviews (local only) so three lessons can pass the AQM gate.
insert into public.lesson_reviews (lesson_id, version_label, score_syllabus, score_accuracy, score_depth, score_instruction,
  score_application, score_exam, score_visual, score_audio, production_review_passed, human_decision)
select id, 'V1.0', 18, 18, 13, 13, 8, 8, 4, 4, true, 'approved' from public.lessons
where id in ('10000000-0000-0000-0000-000000000030', '10000000-0000-0000-0000-000000000031', '10000000-0000-0000-0000-000000000032');
update public.lessons set status = 'published'
where id in ('10000000-0000-0000-0000-000000000030', '10000000-0000-0000-0000-000000000031', '10000000-0000-0000-0000-000000000032');

insert into public.selar_products (selar_product_code, checkout_url, course_id, expected_amount_minor) values
  ('SAMPLE-LOCAL', 'https://selar.com/sample-local-only', '10000000-0000-0000-0000-000000000010', 120000);

insert into public.faqs (question, answer, position, status) values
  ('Sample question?', 'Sample answer for local development.', 1, 'published');
insert into public.site_content (key, title, body, status) values
  ('legal.terms', 'Terms (sample)', 'Placeholder terms for local development only.', 'published'),
  ('legal.privacy', 'Privacy (sample)', 'Placeholder privacy policy for local development only.', 'published');
