-- AQM s.11.3: a published course must state its syllabus version, technical
-- reference date, last academic review date and next scheduled review date.
alter table public.courses
  add constraint courses_currency_required_to_publish check (
    status <> 'published' or (
      syllabus_version is not null and technical_ref_date is not null
      and last_review_on is not null and next_review_on is not null
      and next_review_on > last_review_on
    )
  ) not valid;
alter table public.courses validate constraint courses_currency_required_to_publish;

-- Swap a module or lesson with its neighbour in one transaction (positions are
-- unique but deferrable). SECURITY INVOKER: RLS limits this to admins.
create or replace function public.move_module(p_module uuid, p_direction int)
returns void
language plpgsql
set search_path = ''
as $$
declare
  m public.modules;
  other public.modules;
begin
  if p_direction not in (-1, 1) then raise exception 'direction must be -1 or 1' using errcode = '22023'; end if;
  select * into m from public.modules where id = p_module;
  if m.id is null then raise exception 'Module not found' using errcode = 'P0002'; end if;
  select * into other from public.modules
   where course_id = m.course_id
     and case when p_direction < 0 then position < m.position else position > m.position end
   order by case when p_direction < 0 then -position else position end
   limit 1;
  if other.id is null then return; end if;
  update public.modules set position = other.position where id = m.id;
  update public.modules set position = m.position where id = other.id;
end;
$$;

create or replace function public.move_lesson(p_lesson uuid, p_direction int)
returns void
language plpgsql
set search_path = ''
as $$
declare
  l public.lessons;
  other public.lessons;
begin
  if p_direction not in (-1, 1) then raise exception 'direction must be -1 or 1' using errcode = '22023'; end if;
  select * into l from public.lessons where id = p_lesson;
  if l.id is null then raise exception 'Lesson not found' using errcode = 'P0002'; end if;
  select * into other from public.lessons
   where module_id = l.module_id
     and case when p_direction < 0 then position < l.position else position > l.position end
   order by case when p_direction < 0 then -position else position end
   limit 1;
  if other.id is null then return; end if;
  update public.lessons set position = other.position where id = l.id;
  update public.lessons set position = l.position where id = other.id;
end;
$$;

revoke execute on function public.move_module(uuid, int), public.move_lesson(uuid, int) from public, anon;
grant execute on function public.move_module(uuid, int), public.move_lesson(uuid, int) to authenticated;
