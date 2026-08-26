-- Piano academy MVP schema. Apply with Supabase CLI or SQL editor.
-- Remaining lessons are derived: total_lessons - count(done lessons).

create extension if not exists "pgcrypto";

create type public.user_role as enum ('director', 'teacher');
create type public.pass_status as enum ('active', 'held', 'expired', 'cancelled');
create type public.lesson_kind as enum ('regular', 'makeup');
create type public.lesson_status as enum ('done', 'void');
create type public.student_status as enum ('active', 'archived');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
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
  weekday int not null check (weekday between 0 and 6),
  start_time time not null,
  room text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index students_teacher_id_idx on public.students (teacher_id);
create index passes_student_id_idx on public.passes (student_id);
create index lessons_pass_id_idx on public.lessons (pass_id);
create index schedules_student_id_idx on public.schedules (student_id);

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.passes enable row level security;
alter table public.lessons enable row level security;
alter table public.holds enable row level security;
alter table public.schedules enable row level security;

create or replace function public.is_director()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'director'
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
    - (select count(*)::int from public.lessons where pass_id = p_pass_id and status = 'done')
  );
$$;

-- RLS: directors see all; teachers see assigned students' rows.
create policy profiles_select on public.profiles
  for select to authenticated
  using (true);

create policy profiles_insert on public.profiles
  for insert with check (id = auth.uid());

create policy lessons_write on public.lessons
  for insert with check (public.is_director());

create policy students_select on public.students
  for select using (teacher_id = auth.uid() or public.is_director());

create policy students_write on public.students
  for all using (
    public.is_director() or teacher_id = auth.uid()
  ) with check (
    public.is_director() or teacher_id = auth.uid()
  );

create policy passes_select on public.passes
  for select using (
    public.is_director()
    or exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid())
  );

create policy passes_write on public.passes
  for all using (
    public.is_director()
    or exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid())
  )
  with check (
    public.is_director()
    or exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid())
  );

create policy lessons_select on public.lessons
  for select using (
    public.is_director()
    or exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid())
  );

create policy holds_select on public.holds
  for select using (
    public.is_director()
    or exists (
      select 1 from public.passes p
      join public.students s on s.id = p.student_id
      where p.id = pass_id and s.teacher_id = auth.uid()
    )
  );

create policy schedules_select on public.schedules
  for select using (
    public.is_director()
    or exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid())
  );

create policy schedules_write on public.schedules
  for all using (
    public.is_director()
    or exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid())
  )
  with check (
    public.is_director()
    or exists (select 1 from public.students s where s.id = student_id and s.teacher_id = auth.uid())
  );

create or replace function public.complete_lesson(p_pass_id uuid)
returns public.lessons
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pass public.passes;
  v_student public.students;
  v_remaining int;
  v_lesson public.lessons;
begin
  select * into v_pass from public.passes where id = p_pass_id;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;
  if not public.is_director() and v_student.teacher_id <> auth.uid() then
    raise exception 'forbidden';
  end if;
  if v_pass.status = 'held' then raise exception 'held'; end if;
  if v_pass.status = 'cancelled' then raise exception 'cancelled'; end if;
  if current_date > v_pass.end_on then raise exception 'expired'; end if;
  v_remaining := public.remaining_lessons(p_pass_id);
  if v_remaining <= 0 then raise exception 'no_remaining'; end if;

  insert into public.lessons (pass_id, student_id, teacher_id, kind, status)
  values (v_pass.id, v_student.id, v_student.teacher_id, 'regular', 'done')
  returning * into v_lesson;
  return v_lesson;
end;
$$;

create or replace function public.void_lesson(p_lesson_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lesson public.lessons;
  v_student public.students;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id;
  if not found then raise exception 'no_lesson'; end if;
  select * into v_student from public.students where id = v_lesson.student_id;
  if not public.is_director() and v_student.teacher_id <> auth.uid() then
    raise exception 'forbidden';
  end if;
  if v_lesson.status = 'void' then raise exception 'already_void'; end if;
  update public.lessons set status = 'void' where id = p_lesson_id;
end;
$$;

create or replace function public.apply_hold(p_pass_id uuid, p_days int)
returns public.passes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pass public.passes;
  v_student public.students;
begin
  if p_days < 1 then raise exception 'bad_days'; end if;
  select * into v_pass from public.passes where id = p_pass_id;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;
  if not public.is_director() and v_student.teacher_id <> auth.uid() then
    raise exception 'forbidden';
  end if;
  if v_pass.status = 'cancelled' then raise exception 'cancelled'; end if;

  update public.passes
    set end_on = end_on + p_days,
        status = 'held',
        updated_at = now()
    where id = p_pass_id
    returning * into v_pass;

  insert into public.holds (pass_id, days, start_on, end_on, created_by)
  values (p_pass_id, p_days, current_date, current_date + p_days, auth.uid());

  return v_pass;
end;
$$;

revoke all on function public.complete_lesson(uuid) from public;
revoke all on function public.void_lesson(uuid) from public;
revoke all on function public.apply_hold(uuid, int) from public;
grant execute on function public.complete_lesson(uuid) to authenticated;
grant execute on function public.void_lesson(uuid) to authenticated;
grant execute on function public.apply_hold(uuid, int) to authenticated;

create or replace function public.release_hold(p_pass_id uuid)
returns public.passes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pass public.passes;
  v_student public.students;
begin
  select * into v_pass from public.passes where id = p_pass_id;
  if not found then raise exception 'no_pass'; end if;
  select * into v_student from public.students where id = v_pass.student_id;
  if not public.is_director() and v_student.teacher_id <> auth.uid() then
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
security definer
set search_path = public
as $$
declare
  v_student public.students;
  v_pass public.passes;
  v_start date;
  v_total int;
begin
  select * into v_student from public.students where id = p_student_id;
  if not found then raise exception 'no_student'; end if;
  if not public.is_director() and v_student.teacher_id <> auth.uid() then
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

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, name)
  values (
    new.id,
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'teacher'),
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.release_hold(uuid) from public;
revoke all on function public.create_pass(uuid, int, date, int, text, text, date, int) from public;
grant execute on function public.release_hold(uuid) to authenticated;
grant execute on function public.create_pass(uuid, int, date, int, text, text, date, int) to authenticated;
