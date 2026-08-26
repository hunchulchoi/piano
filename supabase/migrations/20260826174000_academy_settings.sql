-- Academy catalog: rooms, fees by months, open weekdays. Single-row settings.

create table if not exists public.academy_settings (
  id int primary key default 1 check (id = 1),
  rooms text[] not null default array['홀', '레슨실1', '레슨실2'],
  fees jsonb not null default '{"1":120000,"2":240000,"3":360000,"6":720000,"12":1440000}'::jsonb,
  open_weekdays int[] not null default array[1, 2, 3, 4, 5, 6],
  updated_at timestamptz not null default now()
);

insert into public.academy_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.academy_settings enable row level security;

drop policy if exists academy_settings_select on public.academy_settings;
create policy academy_settings_select on public.academy_settings
  for select to authenticated
  using (true);

drop policy if exists academy_settings_write on public.academy_settings;
create policy academy_settings_write on public.academy_settings
  for all using (public.is_director())
  with check (public.is_director());
