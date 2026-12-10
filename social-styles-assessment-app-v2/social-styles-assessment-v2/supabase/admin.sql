-- =====================================================================
-- Admin system (owner-only). Run AFTER schema.sql.
-- * The owner is a row in public.admins. Clients cannot read or write that table
--   (RLS on, no policies, no grants), so nobody can make themselves admin from the app.
-- * Every admin_* function re-checks is_admin() inside the database.
--   A non-admin who calls them directly gets 'forbidden'.
-- =====================================================================
create table public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create function public.admin_list_candidates()
returns table (
  user_id uuid, full_name text, age smallint, email text, phone text,
  registered_at timestamptz, status text, started_at timestamptz, submitted_at timestamptz,
  t_score smallint, a_score smallint, e_score smallint, c_score smallint
) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select p.user_id, p.full_name, p.age, p.email, p.phone, p.created_at,
           case when a.status = 'completed' then 'completed'
                when a.id is not null then 'in_progress' else 'not_started' end,
           a.started_at, a.submitted_at, r.t_score, r.a_score, r.e_score, r.c_score
    from public.profiles p
    left join public.attempts a on a.user_id = p.user_id
    left join public.results  r on r.attempt_id = a.id
    order by a.submitted_at desc nulls last, p.created_at desc;
end $$;

create function public.admin_get_candidate(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare res jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'user_id', p.user_id, 'full_name', p.full_name, 'age', p.age, 'email', p.email, 'phone', p.phone,
    'registered_at', p.created_at,
    'status', case when a.status = 'completed' then 'completed'
                   when a.id is not null then 'in_progress' else 'not_started' end,
    'started_at', a.started_at, 'submitted_at', a.submitted_at, 'extensions_count', a.extensions_count,
    'result', case when r.attempt_id is null then null
                   else jsonb_build_object('T', r.t_score, 'A', r.a_score, 'E', r.e_score, 'C', r.c_score) end,
    'answers', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'question_id', q.id, 'chosen_option', x.chosen_option, 'letter', x.letter,
                 'option1_text', q.option1_text, 'option1_letter', q.option1_letter,
                 'option2_text', q.option2_text, 'option2_letter', q.option2_letter) order by q.id)
        from public.answers x join public.questions q on q.id = x.question_id
        where x.attempt_id = a.id), '[]'::jsonb))
  into res
  from public.profiles p
  left join public.attempts a on a.user_id = p.user_id
  left join public.results  r on r.attempt_id = a.id
  where p.user_id = p_user_id;
  return res;
end $$;

revoke execute on function public.is_admin(), public.admin_list_candidates(),
  public.admin_get_candidate(uuid) from public, anon;
grant execute on function public.is_admin(), public.admin_list_candidates(),
  public.admin_get_candidate(uuid) to authenticated;

-- ---------- Make the OWNER the only admin ----------
-- 1) The owner must first register once in the app with this email.
-- 2) Replace the email below, then run. Check with:  select * from public.admins;
insert into public.admins (user_id)
select id from auth.users where email = 'OWNER_EMAIL_HERE'
on conflict do nothing;
