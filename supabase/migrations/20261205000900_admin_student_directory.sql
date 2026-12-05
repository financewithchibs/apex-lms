-- Admin-only student directory. Emails live in auth.users, which is never
-- exposed through the API; this function returns them to administrators only.
create or replace function public.admin_list_users(p_search text default '', p_limit int default 50, p_offset int default 0, p_user uuid default null)
returns table (
  id uuid, email text, full_name text, phone text, status public.account_status,
  roles public.app_role[], created_at timestamptz, last_sign_in_at timestamptz, active_enrolments bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only administrators can list users' using errcode = '42501';
  end if;
  return query
  select u.id, u.email::text, p.full_name, p.phone, p.status,
         coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = u.id), '{}'),
         u.created_at, u.last_sign_in_at,
         (select count(*) from public.enrolments e where e.user_id = u.id and e.status = 'active')
  from auth.users u
  join public.profiles p on p.id = u.id
  where (p_user is null or u.id = p_user)
    and (coalesce(p_search, '') = ''
     or u.email ilike '%' || p_search || '%'
     or p.full_name ilike '%' || p_search || '%'
     or p.phone ilike '%' || p_search || '%')
  order by u.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

revoke execute on function public.admin_list_users(text, int, int, uuid) from public, anon;
grant execute on function public.admin_list_users(text, int, int, uuid) to authenticated;
