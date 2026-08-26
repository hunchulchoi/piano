-- Teacher can register own students, passes, and create_pass.

drop policy if exists students_write on public.students;
create policy students_write on public.students
  for all using (
    public.is_director() or teacher_id = auth.uid()
  ) with check (
    public.is_director() or teacher_id = auth.uid()
  );

drop policy if exists passes_write on public.passes;
create policy passes_write on public.passes
  for all using (
    public.is_director()
    or exists (
      select 1 from public.students s
      where s.id = student_id and s.teacher_id = auth.uid()
    )
  )
  with check (
    public.is_director()
    or exists (
      select 1 from public.students s
      where s.id = student_id and s.teacher_id = auth.uid()
    )
  );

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
