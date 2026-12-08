-- =============================================================================
-- Clarity Study App — Supabase Postgres Schema & Row Level Security
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. AIHER Academic Hierarchy (Faculty > Institute > Programme > Term > Subject)
-- -----------------------------------------------------------------------------

create table if not exists public.faculties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.institutes (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculties(id) on delete cascade,
  name text not null,
  short_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.programmes (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculties(id) on delete cascade,
  institute_id uuid references public.institutes(id) on delete set null,
  name text not null,
  slug text not null unique,
  term_type text not null default 'semester' check (term_type in ('semester', 'professional_year')),
  duration_terms int not null default 8,
  created_at timestamptz not null default now()
);

create table if not exists public.terms (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id) on delete cascade,
  name text not null,
  sort_order int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.paper_templates (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id) on delete cascade,
  name text not null,
  max_marks int not null default 70,
  duration_minutes int not null default 150,
  instructions jsonb not null default '[]'::jsonb,
  structure jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null,
  city text,
  created_at timestamptz not null default now()
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  name text not null,
  code text not null unique,
  slug text not null unique,
  total_semesters int not null default 8 check (total_semesters between 1 and 12),
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'student' check (role in ('student', 'contributor', 'faculty_admin', 'admin')),
  faculty_id uuid references public.faculties(id) on delete set null,
  programme_id uuid references public.programmes(id) on delete set null,
  term_id uuid references public.terms(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  year int check (year between 1 and 5),
  semester int check (semester between 1 and 10),
  exam_date date,
  exam_label text,
  low_data_mode boolean not null default false,
  is_active boolean not null default true,
  last_sign_in_at timestamptz,
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  term_id uuid references public.terms(id) on delete set null,
  branch_id uuid references public.branches(id) on delete cascade,
  semester int not null check (semester between 1 and 10),
  code text not null,
  name text not null,
  slug text not null unique,
  credits int not null default 4 check (credits between 1 and 10),
  description text,
  marking_scheme text,
  reference_books jsonb not null default '[]'::jsonb,
  download_count int not null default 0,
  created_at timestamptz not null default now(),
  unique (branch_id, semester, code)
);

create table if not exists public.syllabus_versions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  label text not null,
  is_default boolean not null default false,
  source_credit text,
  created_at timestamptz not null default now(),
  unique (subject_id, label)
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  syllabus_version_id uuid not null references public.syllabus_versions(id) on delete cascade,
  unit_number int not null check (unit_number >= 1),
  title text not null,
  hours int not null default 6,
  description text,
  created_at timestamptz not null default now(),
  unique (syllabus_version_id, unit_number)
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  title text not null,
  subtopics text[] not null default '{}',
  sort_order int not null default 1,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. Question Papers & Unit Tagging (for "Most repeated topics")
-- -----------------------------------------------------------------------------

create table if not exists public.papers (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  year int not null check (year between 2005 and 2100),
  month text,
  pattern text,
  exam_type text not null check (exam_type in ('mid-sem', 'end-sem', 're-exam')),
  marks int not null check (marks > 0),
  max_marks int not null default 70 check (max_marks > 0),
  duration_minutes int not null default 150 check (duration_minutes > 0),
  instructions jsonb not null default '["Attempt Q1 or Q2, Q3 or Q4, Q5 or Q6, Q7 or Q8.","Neat diagrams must be drawn wherever necessary.","Figures to the right indicate full marks.","Assume suitable data, if necessary.","Use of scientific calculator is allowed."]'::jsonb,
  is_model_paper boolean not null default false,
  file_url text not null,
  file_size_bytes bigint,
  source_credit text,
  source_url text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  download_count int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.paper_questions (
  id uuid primary key default gen_random_uuid(),
  paper_id uuid not null references public.papers(id) on delete cascade,
  q_number int not null check (q_number between 1 and 8),
  pair_group int not null check (pair_group between 1 and 4),
  sub_part text not null check (sub_part in ('a', 'b', 'c')),
  text text not null,
  marks int not null check (marks > 0),
  unit_id uuid not null references public.units(id) on delete restrict,
  topic_id uuid references public.topics(id) on delete set null,
  co text not null default 'CO1',
  bloom_level text not null default 'Understand' check (bloom_level in ('Remember', 'Understand', 'Apply', 'Analyze')),
  has_diagram boolean not null default false,
  model_answer text,
  unique (paper_id, q_number, sub_part)
);

create table if not exists public.paper_unit_tags (
  id uuid primary key default gen_random_uuid(),
  paper_id uuid not null references public.papers(id) on delete cascade,
  unit_id uuid not null references public.units(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  question_count int not null default 1 check (question_count >= 1),
  unique (paper_id, unit_id, topic_id)
);

-- -----------------------------------------------------------------------------
-- 3. Practicals & Viva Question Bank
-- -----------------------------------------------------------------------------

create table if not exists public.practicals (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  experiment_number int not null check (experiment_number >= 1),
  title text not null,
  aim text not null,
  theory text not null,
  procedure text not null,
  sample_code text,
  sample_language text default 'c' check (sample_language in ('c', 'cpp', 'java', 'python', 'javascript')),
  sample_stdin text default '',
  expected_output text default '',
  diagram_note text,
  lab_manual_url text,
  source_credit text,
  created_at timestamptz not null default now(),
  unique (subject_id, experiment_number)
);

create table if not exists public.viva_questions (
  id uuid primary key default gen_random_uuid(),
  practical_id uuid not null references public.practicals(id) on delete cascade,
  question text not null,
  answer text not null,
  sort_order int not null default 1
);

-- -----------------------------------------------------------------------------
-- 4. Student Study State (Bookmarks, Notes, Unit Progress, Recently Viewed)
-- -----------------------------------------------------------------------------

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('paper', 'topic', 'subject')),
  paper_id uuid references public.papers(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  paper_id uuid references public.papers(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  title text not null,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  unit_id uuid not null references public.units(id) on delete cascade,
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, unit_id)
);

create table if not exists public.recently_viewed (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('subject', 'paper', 'practical')),
  subject_id uuid references public.subjects(id) on delete cascade,
  paper_id uuid references public.papers(id) on delete cascade,
  label text not null,
  href text not null,
  viewed_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. Moderation, Upload Queue & Wrong-File Reports
-- -----------------------------------------------------------------------------

create table if not exists public.uploads_queue (
  id uuid primary key default gen_random_uuid(),
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  semester int not null check (semester between 1 and 10),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  year int not null check (year between 2005 and 2100),
  exam_type text not null check (exam_type in ('mid-sem', 'end-sem', 're-exam')),
  marks int not null check (marks > 0),
  unit_ids uuid[] not null default '{}',
  source_credit text,
  file_url text not null,
  notes text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  paper_id uuid references public.papers(id) on delete set null,
  subject_name text,
  reason text not null,
  details text,
  contact_email text,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  action text not null check (action in ('login_success', 'login_failed', 'role_changed', 'admin_created')),
  ip text,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. In-Browser Code Playground (Snippets & Run Logs)
-- -----------------------------------------------------------------------------

create table if not exists public.code_snippets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  language text not null check (language in ('c', 'cpp', 'java', 'python', 'javascript')),
  source_code text not null,
  stdin text not null default '',
  practical_id uuid references public.practicals(id) on delete set null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.snippet_runs (
  id uuid primary key default gen_random_uuid(),
  snippet_id uuid not null references public.code_snippets(id) on delete cascade,
  status text not null,
  time_ms int,
  created_at timestamptz not null default now()
);

alter table public.code_snippets enable row level security;
alter table public.snippet_runs enable row level security;

create policy "Read own or public code_snippets" on public.code_snippets
  for select using (user_id = auth.uid() or is_public = true or public.current_user_role() = 'admin');
create policy "Manage own code_snippets" on public.code_snippets
  for all using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid());

create policy "Own snippet_runs" on public.snippet_runs
  for all using (
    exists (
      select 1 from public.code_snippets s
      where s.id = snippet_id and (s.user_id = auth.uid() or public.current_user_role() = 'admin')
    )
  );

-- -----------------------------------------------------------------------------
-- 6b. Indexes for Fast Browsing & Search
-- -----------------------------------------------------------------------------

create index if not exists idx_subjects_branch_sem on public.subjects(branch_id, semester);
create index if not exists idx_papers_subject_status on public.papers(subject_id, status, year desc);
create index if not exists idx_paper_unit_tags_unit on public.paper_unit_tags(unit_id);
create index if not exists idx_bookmarks_user on public.bookmarks(user_id, created_at desc);
create index if not exists idx_notes_user on public.notes(user_id, updated_at desc);
create index if not exists idx_progress_user on public.progress(user_id);
create index if not exists idx_uploads_queue_status on public.uploads_queue(status, created_at desc);
create index if not exists idx_reports_status on public.reports(status, created_at desc);

-- Full-text search indexes
create index if not exists idx_subjects_fts on public.subjects
  using gin (to_tsvector('english', coalesce(name, '') || ' ' || coalesce(code, '') || ' ' || coalesce(description, '')));
create index if not exists idx_papers_fts on public.papers
  using gin (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(exam_type, '') || ' ' || year::text));
create index if not exists idx_topics_fts on public.topics
  using gin (to_tsvector('english', coalesce(title, '') || ' ' || array_to_string(subtopics, ' ')));

-- -----------------------------------------------------------------------------
-- 7. Helper Functions & Auth Triggers
-- -----------------------------------------------------------------------------

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid()),
    'student'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and public.current_user_role() <> 'admin' then
    raise exception 'Only admins can change user roles';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_role_guard on public.profiles;
create trigger trg_profiles_role_guard
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

create or replace function public.increment_paper_download(target_paper_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_subject_id uuid;
begin
  update public.papers
  set download_count = download_count + 1
  where id = target_paper_id and status = 'approved'
  returning subject_id into v_subject_id;

  if v_subject_id is not null then
    update public.subjects
    set download_count = download_count + 1
    where id = v_subject_id;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

alter table public.colleges enable row level security;
alter table public.branches enable row level security;
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.syllabus_versions enable row level security;
alter table public.units enable row level security;
alter table public.topics enable row level security;
alter table public.papers enable row level security;
alter table public.paper_questions enable row level security;
alter table public.paper_unit_tags enable row level security;
alter table public.practicals enable row level security;
alter table public.viva_questions enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notes enable row level security;
alter table public.progress enable row level security;
alter table public.recently_viewed enable row level security;
alter table public.uploads_queue enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;

-- Public / student read access on curriculum & approved content
create policy "Public read colleges" on public.colleges for select using (true);
create policy "Admin manage colleges" on public.colleges for all using (public.current_user_role() = 'admin');

create policy "Public read branches" on public.branches for select using (true);
create policy "Admin manage branches" on public.branches for all using (public.current_user_role() = 'admin');

create policy "Public read subjects" on public.subjects for select using (true);
create policy "Admin manage subjects" on public.subjects for all using (public.current_user_role() = 'admin');

create policy "Public read syllabus_versions" on public.syllabus_versions for select using (true);
create policy "Admin manage syllabus_versions" on public.syllabus_versions for all using (public.current_user_role() = 'admin');

create policy "Public read units" on public.units for select using (true);
create policy "Admin manage units" on public.units for all using (public.current_user_role() = 'admin');

create policy "Public read topics" on public.topics for select using (true);
create policy "Admin manage topics" on public.topics for all using (public.current_user_role() = 'admin');

create policy "Public read practicals" on public.practicals for select using (true);
create policy "Admin manage practicals" on public.practicals for all using (public.current_user_role() = 'admin');

create policy "Public read viva_questions" on public.viva_questions for select using (true);
create policy "Admin manage viva_questions" on public.viva_questions for all using (public.current_user_role() = 'admin');

create policy "Public read paper_unit_tags" on public.paper_unit_tags for select using (true);
create policy "Admin manage paper_unit_tags" on public.paper_unit_tags for all using (public.current_user_role() = 'admin');

-- Papers: students read approved only; contributors read own; admins manage all
create policy "Read approved papers" on public.papers
  for select using (
    status = 'approved'
    or uploaded_by = auth.uid()
    or public.current_user_role() = 'admin'
  );
create policy "Admin manage papers" on public.papers
  for all using (public.current_user_role() = 'admin');

create policy "Read approved paper_questions" on public.paper_questions
  for select using (
    exists (
      select 1 from public.papers p
      where p.id = paper_id
        and (p.status = 'approved' or p.uploaded_by = auth.uid() or public.current_user_role() = 'admin')
    )
  );
create policy "Contributors insert paper_questions" on public.paper_questions
  for insert with check (public.current_user_role() in ('contributor', 'admin'));
create policy "Admin manage paper_questions" on public.paper_questions
  for all using (public.current_user_role() = 'admin');

-- Profiles: own profile + admin read/manage all
create policy "Read own or admin profiles" on public.profiles
  for select using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "Insert own profile" on public.profiles
  for insert with check (id = auth.uid());
create policy "Update own or admin profile" on public.profiles
  for update using (id = auth.uid() or public.current_user_role() = 'admin');

-- Bookmarks, notes, progress, recently_viewed: strictly user-owned (admins can also inspect)
create policy "Own bookmarks" on public.bookmarks
  for all using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid());

create policy "Own notes" on public.notes
  for all using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid());

create policy "Own progress" on public.progress
  for all using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid());

create policy "Own recently_viewed" on public.recently_viewed
  for all using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid());

-- Uploads queue: contributors & admins insert; owners read own; admins manage all
create policy "Read own or admin uploads" on public.uploads_queue
  for select using (uploaded_by = auth.uid() or public.current_user_role() = 'admin');
create policy "Contributors insert uploads" on public.uploads_queue
  for insert with check (
    uploaded_by = auth.uid()
    and status = 'pending'
    and public.current_user_role() in ('contributor', 'admin')
  );
create policy "Admin manage uploads" on public.uploads_queue
  for update using (public.current_user_role() = 'admin');
create policy "Admin delete uploads" on public.uploads_queue
  for delete using (public.current_user_role() = 'admin');

-- Reports: anyone authenticated (or takedown endpoint) can insert; reporter & admin can read; admin manages
create policy "Insert reports" on public.reports
  for insert with check (reporter_id is null or reporter_id = auth.uid());
create policy "Read own or admin reports" on public.reports
  for select using (reporter_id = auth.uid() or public.current_user_role() = 'admin');
create policy "Admin manage reports" on public.reports
  for update using (public.current_user_role() = 'admin');

create policy "Admin read audit_logs" on public.audit_logs
  for select using (public.current_user_role() = 'admin');

-- -----------------------------------------------------------------------------
-- 9. Supabase Storage Bucket for PDFs
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('study-pdfs', 'study-pdfs', true)
on conflict (id) do nothing;

create policy "Public read approved study pdfs" on storage.objects
  for select using (bucket_id = 'study-pdfs');

create policy "Contributors upload pending pdfs" on storage.objects
  for insert with check (
    bucket_id = 'study-pdfs'
    and auth.role() = 'authenticated'
    and public.current_user_role() in ('contributor', 'admin')
  );

create policy "Admins delete study pdfs" on storage.objects
  for delete using (
    bucket_id = 'study-pdfs'
    and public.current_user_role() = 'admin'
  );
