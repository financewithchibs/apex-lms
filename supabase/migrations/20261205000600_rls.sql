-- Apex LMS: Row Level Security and privileges.
-- Principle: deny by default. Every table has RLS on; anon/authenticated get
-- only the privileges listed here. Sensitive writes go through SECURITY DEFINER
-- functions that check the caller, or through the server with the service role.

-- Close the default Supabase grants, now and for future tables/functions.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end;
$$;

-- Caller-scoped access helper for policies and the app (never takes a user id).
create or replace function public.can_access_course(p_course uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or public.has_course_access((select auth.uid()), p_course);
$$;

-- has_course_access(user, course) answers about any user: server (service role) only.
revoke execute on function public.has_course_access(uuid, uuid) from public, anon, authenticated;
grant execute on function public.has_course_access(uuid, uuid) to service_role;

-- Functions that must not be callable anonymously.
revoke execute on function public.set_account_status(uuid, public.account_status) from public, anon;
revoke execute on function public.grant_course_access(uuid, uuid, public.enrolment_source, text, int) from public, anon;
revoke execute on function public.revoke_enrolment(uuid, text) from public, anon;
revoke execute on function public.record_lesson_progress(uuid, int, boolean) from public, anon;
revoke execute on function public.start_assessment_attempt(uuid) from public, anon;
revoke execute on function public.get_assessment_paper(uuid) from public, anon;
revoke execute on function public.submit_assessment_attempt(uuid, jsonb) from public, anon;
revoke execute on function public.get_attempt_review(uuid) from public, anon;
grant execute on function
  public.set_account_status(uuid, public.account_status),
  public.grant_course_access(uuid, uuid, public.enrolment_source, text, int),
  public.revoke_enrolment(uuid, text),
  public.record_lesson_progress(uuid, int, boolean),
  public.start_assessment_attempt(uuid),
  public.get_assessment_paper(uuid),
  public.submit_assessment_attempt(uuid, jsonb),
  public.get_attempt_review(uuid)
to authenticated;
grant execute on function
  public.has_role(public.app_role), public.is_admin(), public.is_super_admin(),
  public.can_access_course(uuid), public.can_view_lesson(uuid),
  public.aqm_review_passes(public.lesson_reviews)
to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Identity
-- ---------------------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (full_name, phone, country, marketing_consent) on public.profiles to authenticated;
create policy profiles_own_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy profiles_own_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, insert, delete on public.user_roles to authenticated;
create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy user_roles_super_insert on public.user_roles for insert to authenticated
  with check (public.is_super_admin() and granted_by = (select auth.uid()));
create policy user_roles_super_delete on public.user_roles for delete to authenticated
  using (public.is_super_admin() and user_id <> (select auth.uid()));

grant select on public.audit_logs to authenticated;
create policy audit_logs_admin_select on public.audit_logs for select to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Catalogue: published rows are public; admins manage everything.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['qualifications', 'exam_levels', 'subjects', 'courses', 'bundles', 'modules', 'lessons',
                           'faqs', 'site_content'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %I on public.%I for select to anon, authenticated
                     using (status = 'published' or public.is_admin())$p$, t || '_public_select', t);
    execute format($p$create policy %I on public.%I for all to authenticated
                     using (public.is_admin()) with check (public.is_admin())$p$, t || '_admin_write', t);
  end loop;

  foreach t in array array['course_prerequisites', 'bundle_courses'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %I on public.%I for all to authenticated
                     using (public.is_admin()) with check (public.is_admin())$p$, t || '_admin_write', t);
  end loop;
end;
$$;
create policy course_prerequisites_public_select on public.course_prerequisites for select to anon, authenticated
  using (exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));
create policy bundle_courses_public_select on public.bundle_courses for select to anon, authenticated
  using (exists (select 1 from public.bundles b where b.id = bundle_id and b.status = 'published'));

-- Admin-only tables (full access for admins, nothing for anyone else).
do $$
declare t text;
begin
  foreach t in array array['lesson_reviews', 'video_assets', 'lesson_videos', 'questions', 'answer_options',
                           'reconciliation_cases', 'security_flags'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %I on public.%I for all to authenticated
                     using (public.is_admin()) with check (public.is_admin())$p$, t || '_admin_all', t);
  end loop;
end;
$$;

-- Admin read-only tables (written by the server with the service role).
do $$
declare t text;
begin
  foreach t in array array['payment_events', 'login_events', 'entitlement_events'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format($p$create policy %I on public.%I for select to authenticated using (public.is_admin())$p$,
                   t || '_admin_select', t);
  end loop;
end;
$$;

-- Settings: admins read, super admins change.
grant select, update on public.settings to authenticated;
create policy settings_admin_select on public.settings for select to authenticated using (public.is_admin());
create policy settings_super_update on public.settings for update to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Media resources: visible to those who can view the lesson. Files themselves
-- sit in a private bucket and are served by the server via signed URLs.
-- ---------------------------------------------------------------------------
grant select on public.resources to authenticated;
grant insert, update, delete on public.resources to authenticated;
create policy resources_viewer_select on public.resources for select to authenticated
  using (public.can_view_lesson(lesson_id));
create policy resources_admin_write on public.resources for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Commerce
-- ---------------------------------------------------------------------------
grant select on public.selar_products to anon, authenticated;
grant insert, update, delete on public.selar_products to authenticated;
create policy selar_products_public_select on public.selar_products for select to anon, authenticated
  using (active or public.is_admin());
create policy selar_products_admin_write on public.selar_products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.checkout_intents to authenticated;
grant insert (user_id, selar_product_id, email_at_checkout) on public.checkout_intents to authenticated;
create policy checkout_intents_own_select on public.checkout_intents for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy checkout_intents_own_insert on public.checkout_intents for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Payments: students read their own; nobody but the server writes.
grant select on public.payments to authenticated;
create policy payments_own_select on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- ---------------------------------------------------------------------------
-- Access and learning: students read their own; writes via functions/server.
-- ---------------------------------------------------------------------------
grant select on public.enrolments to authenticated;
create policy enrolments_own_select on public.enrolments for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

grant select on public.lesson_progress to authenticated;
create policy lesson_progress_own_select on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
grant select on public.my_course_progress to authenticated;

grant select on public.assessments to authenticated;
grant insert, update, delete on public.assessments to authenticated;
create policy assessments_enrolled_select on public.assessments for select to authenticated
  using (public.is_admin() or (status = 'published' and public.can_access_course(course_id)));
create policy assessments_admin_write on public.assessments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.assessment_attempts to authenticated;
create policy attempts_own_select on public.assessment_attempts for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

grant select on public.attempt_responses to authenticated;
create policy responses_own_select on public.attempt_responses for select to authenticated
  using (public.is_admin() or exists (
    select 1 from public.assessment_attempts a
    where a.id = attempt_id and a.user_id = (select auth.uid()) and a.status <> 'in_progress'));

grant select on public.playback_sessions to authenticated;
create policy playback_own_select on public.playback_sessions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

grant select on public.announcements to authenticated;
grant insert, update, delete on public.announcements to authenticated;
create policy announcements_select on public.announcements for select to authenticated
  using (public.is_admin() or (status = 'published' and (course_id is null or public.can_access_course(course_id))));
create policy announcements_admin_write on public.announcements for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage buckets (private resources; public course thumbnails)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('resources', 'resources', false, 52428800,
   array['application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('thumbnails', 'thumbnails', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
-- No storage.objects policies for anon/authenticated: uploads and signed URLs
-- are issued by the server after an access check.
