-- Student photo URL (or data URL), guardian phone, and memo.

alter table public.students
  add column if not exists guardian_phone text not null default '',
  add column if not exists photo_url text not null default '',
  add column if not exists memo text not null default '';
