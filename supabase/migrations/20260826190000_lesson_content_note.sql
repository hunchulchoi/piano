-- Lesson content (수업내용) and note (비고) on +1.

alter table public.lessons
  add column if not exists content text not null default '',
  add column if not exists note text not null default '';

create or replace function public.complete_lesson(
  p_pass_id uuid,
  p_content text default '',
  p_note text default ''
)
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

  insert into public.lessons (
    pass_id, student_id, teacher_id, kind, status, content, note
  )
  values (
    v_pass.id,
    v_student.id,
    v_student.teacher_id,
    'regular',
    'done',
    coalesce(p_content, ''),
    coalesce(p_note, '')
  )
  returning * into v_lesson;
  return v_lesson;
end;
$$;
