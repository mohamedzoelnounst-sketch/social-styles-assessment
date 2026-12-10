-- =====================================================================
-- Social Styles Assessment — Supabase schema (PROPOSAL, pending sign-off)
-- Rules enforced HERE, not in the UI:
--   * one attempt per account  -> UNIQUE(attempts.user_id)
--   * timer is server-owned    -> attempts.deadline_at, checked in every RPC
--   * no direct writes         -> clients have SELECT only; all writes go
--                                 through SECURITY DEFINER functions
--   * submit is idempotent     -> row lock + status check; scoring is computed
--                                 server-side from stored answers
-- The app never needs the service-role key.
-- =====================================================================

-- ---------- Questions (static, read-only; exact wording from the .docx) ----------
create table public.questions (
  id             smallint primary key check (id between 1 and 30),
  option1_text   text not null,
  option1_letter char(1)  not null check (option1_letter in ('T','A','E','C')),
  option2_text   text not null,
  option2_letter char(1)  not null check (option2_letter in ('T','A','E','C')),
  check (option1_letter <> option2_letter)
);

-- ---------- Candidate profile ----------
create table public.profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null
             check (array_length(regexp_split_to_array(btrim(full_name), '\s+'), 1) >= 4
                    and char_length(full_name) <= 150),
  age        smallint not null check (age between 10 and 100),
  email      text not null,                       -- always copied from the auth JWT
  phone      text not null check (phone ~ '^\+?[0-9]{7,15}$'),
  created_at timestamptz not null default now()
);

-- ---------- Attempt (max ONE per user, forever) ----------
create table public.attempts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null unique references auth.users(id) on delete cascade,
  status           text not null default 'in_progress' check (status in ('in_progress','completed')),
  started_at       timestamptz not null default now(),
  deadline_at      timestamptz not null,
  extensions_count smallint not null default 0,
  submitted_at     timestamptz,
  check ((status = 'completed') = (submitted_at is not null))
);

create table public.attempt_extensions (
  id         bigint generated always as identity primary key,
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  minutes    smallint not null check (minutes in (2,4,5)),
  granted_at timestamptz not null default now()
);

create table public.answers (
  attempt_id    uuid not null references public.attempts(id) on delete cascade,
  question_id   smallint not null references public.questions(id),
  chosen_option smallint not null check (chosen_option in (1,2)),
  letter        char(1)  not null check (letter in ('T','A','E','C')),
  answered_at   timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

create table public.results (
  attempt_id uuid primary key references public.attempts(id) on delete cascade,
  user_id    uuid not null unique references auth.users(id) on delete cascade,
  t_score    smallint not null check (t_score between 0 and 15),
  a_score    smallint not null check (a_score between 0 and 15),
  e_score    smallint not null check (e_score between 0 and 15),
  c_score    smallint not null check (c_score between 0 and 15),
  created_at timestamptz not null default now(),
  check (t_score + a_score + e_score + c_score = 30)
);

-- Completed attempts are frozen even against a future bug / manual SQL mistake.
create function public.attempts_freeze() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = 'completed' then raise exception 'attempt_frozen'; end if;
  if new.user_id <> old.user_id then raise exception 'immutable_user'; end if;
  return new;
end $$;
create trigger attempts_freeze_trg before update on public.attempts
  for each row execute function public.attempts_freeze();

-- ---------- RLS + privileges: clients can only READ their own rows ----------
alter table public.questions          enable row level security;
alter table public.profiles           enable row level security;
alter table public.attempts           enable row level security;
alter table public.attempt_extensions enable row level security;
alter table public.answers            enable row level security;
alter table public.results            enable row level security;

revoke all on public.questions, public.profiles, public.attempts,
              public.attempt_extensions, public.answers, public.results from anon, authenticated;
grant select on public.questions, public.profiles, public.attempts,
                public.attempt_extensions, public.answers, public.results to authenticated;

create policy q_read   on public.questions for select to authenticated using (true);
create policy p_own    on public.profiles  for select to authenticated using (user_id = auth.uid());
create policy a_own    on public.attempts  for select to authenticated using (user_id = auth.uid());
create policy r_own    on public.results   for select to authenticated using (user_id = auth.uid());
create policy x_own    on public.attempt_extensions for select to authenticated
  using (exists (select 1 from public.attempts t where t.id = attempt_id and t.user_id = auth.uid()));
create policy ans_own  on public.answers   for select to authenticated
  using (exists (select 1 from public.attempts t where t.id = attempt_id and t.user_id = auth.uid()));
-- No INSERT/UPDATE/DELETE policies or grants exist: every write is an RPC below.

-- ---------- RPCs (the only write path) ----------
create function public.upsert_profile(p_full_name text, p_age int, p_phone text)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); mail text := auth.jwt() ->> 'email';
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.attempts where user_id = uid) then raise exception 'profile_locked'; end if;
  insert into public.profiles(user_id, full_name, age, email, phone)
  values (uid, btrim(p_full_name), p_age, mail, btrim(p_phone))
  on conflict (user_id) do update
    set full_name = excluded.full_name, age = excluded.age, phone = excluded.phone;
end $$;

create function public.start_attempt()
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); aid uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where user_id = uid) then raise exception 'profile_required'; end if;
  -- Idempotent: an existing attempt (any status) is returned untouched; the 20-min clock is never reset.
  insert into public.attempts(user_id, deadline_at) values (uid, now() + interval '20 minutes')
  on conflict (user_id) do nothing;
  select id into aid from public.attempts where user_id = uid;
  return aid;
end $$;

create function public.get_my_state()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); a public.attempts; res public.results;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into a from public.attempts where user_id = uid;
  select * into res from public.results where user_id = uid;
  return jsonb_build_object(
    'server_now',  now(),
    'has_profile', exists (select 1 from public.profiles where user_id = uid),
    'attempt',     case when a.id is null then null else jsonb_build_object(
                     'id', a.id, 'status', a.status, 'started_at', a.started_at,
                     'deadline_at', a.deadline_at, 'extensions_count', a.extensions_count) end,
    'answers',     coalesce((select jsonb_object_agg(question_id, chosen_option)
                             from public.answers where attempt_id = a.id), '{}'::jsonb),
    'result',      case when res.attempt_id is null then null else jsonb_build_object(
                     'T', res.t_score, 'A', res.a_score, 'E', res.e_score, 'C', res.c_score) end);
end $$;

create function public.save_answer(p_question_id int, p_option int)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); a public.attempts; l char(1);
begin
  select * into a from public.attempts where user_id = uid for update;
  if a.id is null then raise exception 'no_attempt'; end if;
  if a.status <> 'in_progress' then raise exception 'already_completed'; end if;
  if now() > a.deadline_at + interval '5 seconds' then raise exception 'time_expired'; end if;
  select case p_option when 1 then option1_letter when 2 then option2_letter end into l
    from public.questions where id = p_question_id;
  if l is null then raise exception 'invalid_answer'; end if;
  insert into public.answers(attempt_id, question_id, chosen_option, letter)
  values (a.id, p_question_id, p_option, l)
  on conflict (attempt_id, question_id)
  do update set chosen_option = excluded.chosen_option, letter = excluded.letter, answered_at = now();
end $$;

create function public.extend_attempt(p_minutes int)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); a public.attempts; nd timestamptz;
begin
  if p_minutes not in (2,4,5) then raise exception 'invalid_extension'; end if;
  select * into a from public.attempts where user_id = uid for update;
  if a.id is null then raise exception 'no_attempt'; end if;
  if a.status <> 'in_progress' then raise exception 'already_completed'; end if;
  if now() < a.deadline_at - interval '2 seconds' then raise exception 'not_expired'; end if;
  nd := now() + make_interval(mins => p_minutes);   -- time spent on the dialog is not charged
  update public.attempts set deadline_at = nd, extensions_count = extensions_count + 1 where id = a.id;
  insert into public.attempt_extensions(attempt_id, minutes) values (a.id, p_minutes);
  return nd;
end $$;

create function public.submit_assessment()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); a public.attempts; n int; r public.results;
begin
  select * into a from public.attempts where user_id = uid for update;   -- serialises double-clicks / multi-tab
  if a.id is null then raise exception 'no_attempt'; end if;
  if a.status = 'completed' then                                          -- idempotent
    select * into r from public.results where attempt_id = a.id;
    return jsonb_build_object('T', r.t_score, 'A', r.a_score, 'E', r.e_score, 'C', r.c_score);
  end if;
  if now() > a.deadline_at + interval '5 seconds' then raise exception 'time_expired'; end if;
  select count(*) into n from public.answers where attempt_id = a.id;
  if n <> 30 then raise exception 'incomplete'; end if;
  insert into public.results(attempt_id, user_id, t_score, a_score, e_score, c_score)
  select a.id, uid,
         count(*) filter (where letter = 'T'), count(*) filter (where letter = 'A'),
         count(*) filter (where letter = 'E'), count(*) filter (where letter = 'C')
  from public.answers where attempt_id = a.id
  returning * into r;
  update public.attempts set status = 'completed', submitted_at = now() where id = a.id;
  return jsonb_build_object('T', r.t_score, 'A', r.a_score, 'E', r.e_score, 'C', r.c_score);
end $$;

revoke execute on function public.upsert_profile(text,int,text), public.start_attempt(),
  public.get_my_state(), public.save_answer(int,int), public.extend_attempt(int),
  public.submit_assessment() from public, anon;
grant execute on function public.upsert_profile(text,int,text), public.start_attempt(),
  public.get_my_state(), public.save_answer(int,int), public.extend_attempt(int),
  public.submit_assessment() to authenticated;

-- ---------- Seed: the 30 question pairs (generated from the .docx, wording untouched) ----------
insert into public.questions (id,option1_text,option1_letter,option2_text,option2_letter) values
(1,'دائما اطلع الاخرين علي ما يدور في ذهني','T','لا ارغب في اطلاع الاخرين علي ما يدور في ذهني','A'),
(2,'اتعامل مع الاخرين بهدوء وبرود','C','اتعامل مع الاخرين بحميمية وصداقة','E'),
(3,'ارغب في اظهار عواطفي ومشاعري للاخرين','E','ارغب في اخفاء عواطفي ومشاعري.','C'),
(4,'اري انني اتحدث بسرعه','T','اري انني اتحدث بشيء من البطئ','A'),
(5,'اري انني شخصية تحب المخاطره','T','لا اري انني شحصية تحب المخاطره واتفاداها','A'),
(6,'انا شحصية مرحه ومحب للآخرين.','E','انا شخصية جادة وحازمه.','C'),
(7,'اري انني شخصية مبادرة عند التعامل مع الاخرين.','T','انتظر الاخرين ليبادروا عند التعامل معهم.','A'),
(8,'ابني حديثي مع الاخرون علي افكاري الخاصة.','E','ابني حديثي مع الاخرين علي حقائق ومعلومات.','C'),
(9,'اري انني احب العمل الجماعي.','E','اري انني احب العمل بمفردي.','C'),
(10,'احب ان اتصدي للمواقف واكون في الامام.','T','احب ان ابقي خلقا دون التصدي للمواقف.','A'),
(11,'اري انني شخصية مباشره وسهل الانقياد.','T','اري انني شخصية هادئة ومعتدله الطبع.','A'),
(12,'اركز دائما علي نتائج الاشياء.','T','اركز دائما علي الطريقة او الاجراء الذي تم الحصول به علي النتائج.','A'),
(13,'دائما اهتم بما يشعر به الاخرون.','E','دائما اهتم بما يفكر به الاخرون.','C'),
(14,'ارغب دائما في التعامل مع الآخرون بشكل عفوي وغير رسمي','E','ارغب دائما في التعامل مع الاخرين بشكل حازم ورسمي','C'),
(15,'ارغب في التعامل مع الاخرين وبشكل شخصي','C','ارغب في التعامل مع الاخرين بشكل شخصي بصوره اكبر','E'),
(16,'عند حدوث النزاعات اكون في الامام للتصدي','T','عند حدوث النزاعات اتفادي التصدي والمواجهه.','A'),
(17,'اري انني قليل الصبر في تحمل الاخرون','T','اري انني صبور وارغب في تحمل الاخرون','A'),
(18,'اري انني كثير التعامل مع الآخرون','E','اري انني قليل او محدود التعامل مع الاخرون','C'),
(19,'اري انني اهتم بانجاز المهام كثيراً','C','اري انني اهتم بخلق علاقات انسانية كثيراً.','E'),
(20,'ارغب دائما في ان اكون متحفظ مع الاخرون','C','اري انني متفتح وشفاف في التعامل مع الاخرون','E'),
(21,'اري انني في حالة تنافس دائم مع الاخرون','T','اري انني متعاون جيد مع الاخرون.','A'),
(22,'اري انني لا اتعامل مع الاخرين بفعالية','A','اري انني فعال في  التعامل مع الاخرون','T'),
(23,'اري انني لا اكترث كثيرا لمشاعر الاخرون','C','اري انني اهتم وابالي باحاسيس الاخرون','E'),
(24,'اري انني اتخذ القرارات بشكل سريع وفوري','T','اري انني استغرق وقتا طويلا لاتخاذ القرارات','A'),
(25,'اري انني شخصية صبورة وهادئه وسهلة الانقياد','E','اري انني شخصية متوازنه في احتياجاتي وتلبية احتياجات الاخرون.','C'),
(26,'ارغب في ان اكون تابعا منقاداً.','A','ارغب في ان اكون موجها لافعال الاخرين','T'),
(27,'احب ان اكون حذر في تواصلي مع الاخرون','C','اري انني مندفع ومتهور في تواصلي في الاخرون','E'),
(28,'ارغب في الاحتفاظ بافكاري لنفسي','A','احب ان اشارك الاخرين افكاري','T'),
(29,'احب ان يعمل الاخرون الاشياء بطريقتي','T','منفتح واتقبل طرق الاخرون في عمل الاشياء','A'),
(30,'ارغب في مشاركه الاخرون لاحساسي ومشاعري الخاصة','E','لا ارغب في مشاركه الاخرون احاسيسي ومشاعري الخاصة','C');
