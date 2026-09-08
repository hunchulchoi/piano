-- Piano academy schema for direct Postgres (no Supabase auth/RLS).

create extension if not exists "pgcrypto";

create type public.user_role as enum ('director', 'teacher');
create type public.pass_status as enum ('active', 'held', 'expired', 'cancelled');
create type public.lesson_kind as enum ('regular', 'makeup');
create type public.lesson_status as enum ('done', 'void');
create type public.student_status as enum ('active', 'archived');

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  login_id text not null unique,
  password_hash text not null,
  role public.user_role not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  guardian_phone text not null default '',
  photo_url text not null default '',
  memo text not null default '',
  teacher_id uuid not null references public.profiles (id),
  status public.student_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.passes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  months int not null check (months in (1, 2, 3, 6, 12)),
  total_lessons int not null check (total_lessons > 0),
  paid_on date not null,
  start_on date not null,
  end_on date not null,
  paid_amount int not null default 0,
  pay_method text not null default 'card' check (pay_method in ('card', 'cash')),
  memo text not null default '',
  status public.pass_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  pass_id uuid not null references public.passes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  taught_at timestamptz not null default now(),
  kind public.lesson_kind not null default 'regular',
  status public.lesson_status not null default 'done',
  content text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

create table public.holds (
  id uuid primary key default gen_random_uuid(),
  pass_id uuid not null references public.passes (id) on delete cascade,
  days int not null check (days >= 1),
  start_on date not null,
  end_on date not null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  weekday int not null check (weekday between 0 and 6),
  start_time time not null,
  room text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.academy_settings (
  id int primary key default 1 check (id = 1),
  rooms text[] not null default array['홀', '레슨실1', '레슨실2'],
  fees jsonb not null default '{"1":120000,"2":240000,"3":360000,"6":720000,"12":1440000}'::jsonb,
  open_weekdays int[] not null default array[1, 2, 3, 4, 5, 6],
  updated_at timestamptz not null default now()
);

insert into public.academy_settings (id) values (1) on conflict (id) do nothing;

create table public.student_teacher_history (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index students_teacher_id_idx on public.students (teacher_id);
create index passes_student_id_idx on public.passes (student_id);
create index lessons_pass_id_idx on public.lessons (pass_id);
create index schedules_student_id_idx on public.schedules (student_id);
create index schedules_teacher_id_idx on public.schedules (teacher_id);

create or replace function public.is_director(p_actor_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_actor_id and p.role = 'director'
  );
$$;

create or replace function public.remaining_lessons(p_pass_id uuid)
returns int
language sql
stable
as $$
  select greatest(
    0,
    (select total_lessons from public.passes where id = p_pass_id)
    - (select count(*)::int from public.lessons
       where pass_id = p_pass_id and status = 'done')
  );
$$;

create or replace function public.can_access_student(p_actor_id uuid, p_student_id uuid)
returns boolean
language sql
stable
as $$
  select public.is_director(p_actor_id)
    or exists (
      select 1 from public.students st
      where st.id = p_student_id and st.teacher_id = p_actor_id
    )
    or exists (
      select 1 from public.schedules sc
      where sc.student_id = p_student_id and sc.teacher_id = p_actor_id and sc.active
    );
$$;

create or replace function public.complete_lesson(
  p_actor_id uuid,
  p_pass_id uuid,
  p_content text default '',
  p_note text default '',
  p_teacher_id uuid default null
)
returns public.lessons
language plpgsql
as $$
declare
  v_pass public.passes;
  v_student public.students;
  v_teacher_id uuid;
  v_remaining int;
  v_lesson public.lessons;
begin
  select * into v_pass from public.passes where id = p_pass_id for update;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;

  if public.is_director(p_actor_id) then
    v_teacher_id := coalesce(p_teacher_id, v_student.teacher_id);
  else
    v_teacher_id := p_actor_id;
    if not public.can_access_student(p_actor_id, v_student.id) then
      raise exception 'forbidden';
    end if;
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = v_teacher_id and p.role = 'teacher'
  ) then raise exception 'no_teacher'; end if;
  if v_pass.status = 'held' then raise exception 'held'; end if;
  if v_pass.status = 'cancelled' then raise exception 'cancelled'; end if;
  if current_date > v_pass.end_on then raise exception 'expired'; end if;
  v_remaining := public.remaining_lessons(p_pass_id);
  if v_remaining <= 0 then raise exception 'no_remaining'; end if;

  insert into public.lessons (
    pass_id, student_id, teacher_id, kind, status, content, note
  ) values (
    v_pass.id, v_student.id, v_teacher_id, 'regular', 'done',
    coalesce(p_content, ''), coalesce(p_note, '')
  ) returning * into v_lesson;
  return v_lesson;
end;
$$;

create or replace function public.void_lesson(p_actor_id uuid, p_lesson_id uuid)
returns void
language plpgsql
as $$
declare
  v_lesson public.lessons;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id;
  if not found then raise exception 'no_lesson'; end if;
  if not public.can_access_student(p_actor_id, v_lesson.student_id) then
    raise exception 'forbidden';
  end if;
  if v_lesson.status = 'void' then raise exception 'already_void'; end if;
  update public.lessons set status = 'void' where id = p_lesson_id;
end;
$$;

create or replace function public.apply_hold(
  p_actor_id uuid, p_pass_id uuid, p_days int
)
returns public.passes
language plpgsql
as $$
declare
  v_pass public.passes;
  v_student public.students;
begin
  if p_days < 1 then raise exception 'bad_days'; end if;
  select * into v_pass from public.passes where id = p_pass_id;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;
  if not public.can_access_student(p_actor_id, v_student.id) then
    raise exception 'forbidden';
  end if;
  if v_pass.status = 'cancelled' then raise exception 'cancelled'; end if;

  update public.passes
    set end_on = end_on + p_days, status = 'held', updated_at = now()
    where id = p_pass_id
    returning * into v_pass;

  insert into public.holds (pass_id, days, start_on, end_on, created_by)
  values (p_pass_id, p_days, current_date, current_date + p_days, p_actor_id);

  return v_pass;
end;
$$;

create or replace function public.release_hold(p_actor_id uuid, p_pass_id uuid)
returns public.passes
language plpgsql
as $$
declare
  v_pass public.passes;
  v_student public.students;
begin
  select * into v_pass from public.passes where id = p_pass_id;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;
  if not public.can_access_student(p_actor_id, v_student.id) then
    raise exception 'forbidden';
  end if;
  if v_pass.status <> 'held' then raise exception 'not_held'; end if;
  update public.passes
    set status = 'active', updated_at = now()
    where id = p_pass_id
    returning * into v_pass;
  return v_pass;
end;
$$;

create or replace function public.create_pass(
  p_actor_id uuid,
  p_student_id uuid,
  p_months int,
  p_paid_on date,
  p_paid_amount int,
  p_memo text default '',
  p_pay_method text default 'card',
  p_start_on date default null,
  p_total_lessons int default null
)
returns public.passes
language plpgsql
as $$
declare
  v_student public.students;
  v_pass public.passes;
  v_start date;
  v_total int;
begin
  select * into v_student from public.students where id = p_student_id;
  if not found then raise exception 'no_student'; end if;
  if not public.can_access_student(p_actor_id, v_student.id) then
    raise exception 'forbidden';
  end if;
  if p_months not in (1, 2, 3, 6, 12) then raise exception 'bad_months'; end if;
  v_start := coalesce(p_start_on, p_paid_on);
  v_total := coalesce(p_total_lessons, p_months * 4);
  insert into public.passes (
    student_id, teacher_id, months, total_lessons, paid_on, start_on, end_on,
    paid_amount, pay_method, memo, status
  ) values (
    v_student.id, v_student.teacher_id, p_months, v_total, p_paid_on, v_start,
    (v_start + (p_months || ' months')::interval)::date,
    p_paid_amount, coalesce(p_pay_method, 'card'), coalesce(p_memo, ''), 'active'
  ) returning * into v_pass;
  return v_pass;
end;
$$;
