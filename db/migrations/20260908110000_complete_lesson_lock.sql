-- Serialize complete_lesson remaining check.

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
