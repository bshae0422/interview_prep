-- Interview Prep Platform Database Schema

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Enum types
create type user_role as enum ('STUDENT', 'MENTOR', 'ADMIN');
create type stream_type as enum ('HUMANITIES', 'SOCIAL', 'NATURAL');
create type session_status as enum ('DRAFT', 'COMPLETED', 'FEEDBACK_REQUESTED');

-- Profiles table (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text,
  role user_role default 'STUDENT',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);
-- Allow admins and mentors to view all profiles
create policy "profiles_select_admin" on public.profiles for select using (
  exists (select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'MENTOR'))
);

-- Universities table
create table if not exists public.universities (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  created_at timestamp with time zone default now()
);

alter table public.universities enable row level security;
create policy "universities_select_all" on public.universities for select to authenticated using (true);
create policy "universities_insert_admin" on public.universities for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'ADMIN')
);
create policy "universities_update_admin" on public.universities for update using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'ADMIN')
);

-- Questions table (기출문제)
create table if not exists public.questions (
  id uuid primary key default uuid_generate_v4(),
  university_id uuid references public.universities(id) on delete cascade,
  admission_type text not null,
  year integer not null,
  stream stream_type not null,
  title text not null,
  content text not null,
  pdf_url text,
  model_answer text,
  created_by uuid references auth.users(id),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.questions enable row level security;
create policy "questions_select_all" on public.questions for select to authenticated using (true);
create policy "questions_insert_admin" on public.questions for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'ADMIN')
);
create policy "questions_update_admin" on public.questions for update using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'ADMIN')
);
create policy "questions_delete_admin" on public.questions for delete using (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'ADMIN')
);

-- Sessions table (면접 시뮬레이션 세션)
create table if not exists public.sessions (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid references auth.users(id) on delete cascade not null,
  question_id uuid references public.questions(id) on delete cascade not null,
  memo text,
  media_url text,
  analysis_time integer default 600,
  answer_time integer default 300,
  status session_status default 'DRAFT',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.sessions enable row level security;
create policy "sessions_select_own" on public.sessions for select using (auth.uid() = student_id);
create policy "sessions_insert_own" on public.sessions for insert with check (auth.uid() = student_id);
create policy "sessions_update_own" on public.sessions for update using (auth.uid() = student_id);
create policy "sessions_delete_own" on public.sessions for delete using (auth.uid() = student_id);
-- Allow mentors to view sessions that requested feedback
create policy "sessions_select_mentor" on public.sessions for select using (
  exists (select 1 from public.profiles where id = auth.uid() and role in ('MENTOR', 'ADMIN'))
  and status = 'FEEDBACK_REQUESTED'
);

-- Feedbacks table (멘토 피드백)
create table if not exists public.feedbacks (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid references public.sessions(id) on delete cascade not null,
  mentor_id uuid references auth.users(id) not null,
  comment text not null,
  tags text[] default '{}',
  created_at timestamp with time zone default now()
);

alter table public.feedbacks enable row level security;
-- Students can view feedback on their sessions
create policy "feedbacks_select_student" on public.feedbacks for select using (
  exists (select 1 from public.sessions where sessions.id = feedbacks.session_id and sessions.student_id = auth.uid())
);
-- Mentors can view and create feedback
create policy "feedbacks_select_mentor" on public.feedbacks for select using (
  exists (select 1 from public.profiles where id = auth.uid() and role in ('MENTOR', 'ADMIN'))
);
create policy "feedbacks_insert_mentor" on public.feedbacks for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role in ('MENTOR', 'ADMIN'))
  and auth.uid() = mentor_id
);
create policy "feedbacks_update_mentor" on public.feedbacks for update using (auth.uid() = mentor_id);

-- Scraps table (스크랩)
create table if not exists public.scraps (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  question_id uuid references public.questions(id) on delete cascade not null,
  created_at timestamp with time zone default now(),
  unique(user_id, question_id)
);

alter table public.scraps enable row level security;
create policy "scraps_select_own" on public.scraps for select using (auth.uid() = user_id);
create policy "scraps_insert_own" on public.scraps for insert with check (auth.uid() = user_id);
create policy "scraps_delete_own" on public.scraps for delete using (auth.uid() = user_id);

-- Trigger to auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data ->> 'role')::user_role, 'STUDENT')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Insert sample universities
insert into public.universities (name) values
  ('서울대학교'),
  ('연세대학교'),
  ('고려대학교'),
  ('성균관대학교'),
  ('한양대학교'),
  ('서강대학교'),
  ('중앙대학교'),
  ('경희대학교'),
  ('이화여자대학교'),
  ('한국외국어대학교')
on conflict (name) do nothing;
