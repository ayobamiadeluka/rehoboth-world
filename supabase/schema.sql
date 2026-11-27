-- Rechobothworld Limited: initial relational schema.
-- Review and apply in a development Supabase project first.
create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'student');
create type public.course_status as enum ('draft', 'published', 'archived');
create type public.submission_status as enum ('submitted', 'under_review', 'needs_revision', 'approved');
create type public.opportunity_status as enum ('draft', 'published', 'closed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text,
  role public.app_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  thumbnail_url text,
  price_kobo bigint not null default 0 check (price_kobo >= 0),
  access_days integer not null default 90 check (access_days > 0),
  status public.course_status not null default 'draft',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  content text,
  video_url text,
  resource_url text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  source text not null check (source in ('individual_purchase','subscription','admin_grant')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  status text not null default 'active' check (status in ('active','expired','revoked')),
  created_at timestamptz not null default now(),
  unique(student_id, course_id, starts_at)
);

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_kobo bigint not null check (price_kobo >= 0),
  interval_unit text not null check (interval_unit in ('monthly','annually')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.plan_courses (
  plan_id uuid not null references public.subscription_plans(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  primary key(plan_id, course_id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id),
  paystack_customer_code text,
  paystack_subscription_code text,
  status text not null default 'pending',
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id),
  course_id uuid references public.courses(id),
  subscription_id uuid references public.subscriptions(id),
  provider text not null default 'paystack',
  reference text not null unique,
  amount_kobo bigint not null check (amount_kobo >= 0),
  currency text not null default 'NGN',
  status text not null default 'pending' check (status in ('pending','success','failed','refunded')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  assessment_type text not null check (assessment_type in ('quick_test','module_exam')),
  duration_minutes integer,
  pass_mark numeric(5,2),
  max_attempts integer,
  weight numeric(5,2) not null default 0 check (weight >= 0),
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  question_text text not null,
  options jsonb not null,
  correct_option_index integer not null,
  points numeric(8,2) not null default 1,
  position integer not null default 0
);

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score numeric(8,2),
  possible_score numeric(8,2),
  answers jsonb,
  status text not null default 'in_progress'
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  instructions text not null,
  due_at timestamptz,
  weight numeric(5,2) not null default 0 check (weight >= 0),
  created_at timestamptz not null default now()
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  file_urls jsonb not null default '[]'::jsonb,
  portfolio_url text,
  notes text,
  status public.submission_status not null default 'submitted',
  score numeric(8,2),
  feedback text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed boolean not null default false,
  last_position_seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  unique(student_id, lesson_id)
);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id),
  course_id uuid not null references public.courses(id),
  verification_code text not null unique,
  final_score numeric(5,2) not null check (final_score >= 70 and final_score <= 100),
  issued_at timestamptz not null default now(),
  pdf_url text,
  unique(student_id, course_id)
);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  body text not null,
  cover_image_url text,
  published boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.youtube_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  youtube_url text not null,
  category text,
  published boolean not null default true,
  position integer not null default 0
);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  organisation_name text not null,
  description text not null,
  opportunity_type text not null,
  application_deadline timestamptz,
  application_instructions text,
  status public.opportunity_status not null default 'draft',
  verified_by uuid references public.profiles(id),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.opportunity_applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  cover_note text,
  cv_url text,
  status text not null default 'submitted',
  created_at timestamptz not null default now(),
  unique(opportunity_id, student_id)
);

create table public.consultancy_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  service_type text,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- Security note:
-- Enable RLS and add policies before exposing tables to browser clients.
-- Never trust a client-supplied role or payment status.
-- Assign admin roles only through a trusted server-side process.
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.plan_courses enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.assessments enable row level security;
alter table public.questions enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.certificates enable row level security;
alter table public.blog_posts enable row level security;
alter table public.youtube_videos enable row level security;
alter table public.opportunities enable row level security;
alter table public.opportunity_applications enable row level security;
alter table public.consultancy_enquiries enable row level security;

-- Starter public-read policies for published marketing content only.
create policy "Anyone can read published courses" on public.courses for select using (status = 'published');
create policy "Anyone can read published blog posts" on public.blog_posts for select using (published = true);
create policy "Anyone can read published videos" on public.youtube_videos for select using (published = true);
create policy "Anyone can read published opportunities" on public.opportunities for select using (status = 'published');

-- Private student/admin policies are intentionally not guessed here.
-- Add reviewed policies for every private table before production launch.
