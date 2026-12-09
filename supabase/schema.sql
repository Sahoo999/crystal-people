-- =============================================================================
-- Crystal People (Lite) — Supabase Schema & Demo Seed (20 Crystal Group Employees)
-- Run this in your Supabase Dashboard -> SQL Editor.
-- Safe to re-run (idempotent).
-- =============================================================================

create extension if not exists pgcrypto;

-- 1. Employees table (20 team members at Crystal Group)
create table if not exists public.employees (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null,
  department text not null,
  manager_name text not null default 'Sarah Chen',
  avatar_color text not null default '#0f766e',
  created_at timestamptz not null default now()
);

-- 2. Monthly Reviews table
-- Requirement: "One row per monthly review: score, comment, employee, timestamp"
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null references public.employees(id) on delete cascade,
  employee_name text not null,
  review_month text not null check (review_month ~ '^\d{4}-\d{2}$'),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance smallint not null check (attendance between 1 and 5),
  teamwork smallint not null check (teamwork between 1 and 5),
  score numeric(3, 2) generated always as (
    round(((output_quality + attendance + teamwork)::numeric / 3.0), 2)
  ) stored,
  comment text not null,
  reviewer_name text not null default 'Sarah Chen',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_employee_month unique (employee_id, review_month)
);

create index if not exists idx_reviews_employee_month
  on public.reviews (employee_id, review_month desc);

create index if not exists idx_reviews_month
  on public.reviews (review_month desc);

-- Keep updated_at current on edits
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at
before update on public.reviews
for each row
execute function public.set_updated_at();

-- Prototype RLS policies (no auth system required per assignment spec;
-- swap for auth.uid()-scoped policies when adding Supabase Auth in production).
alter table public.employees enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "Prototype read employees" on public.employees;
create policy "Prototype read employees"
  on public.employees for select
  using (true);

drop policy if exists "Prototype manage reviews" on public.reviews;
create policy "Prototype manage reviews"
  on public.reviews for all
  using (true)
  with check (true);

-- 3. Seed 20 Crystal Group employees
insert into public.employees (id, name, email, role, department, manager_name, avatar_color)
values
  ('emp-01', 'Aarav Patel',     'aarav.patel@crystalgroup.io',     'Senior Full-Stack Engineer', 'Engineering',      'Sarah Chen', '#0f766e'),
  ('emp-02', 'Maya Lin',        'maya.lin@crystalgroup.io',        'Product Designer',           'Design',           'Sarah Chen', '#0369a1'),
  ('emp-03', 'Liam O''Connor',  'liam.oconnor@crystalgroup.io',    'Backend Engineer',           'Engineering',      'Sarah Chen', '#4338ca'),
  ('emp-04', 'Priya Nair',      'priya.nair@crystalgroup.io',      'Product Manager',            'Product',          'Sarah Chen', '#7c2d12'),
  ('emp-05', 'Noah Takahashi',  'noah.takahashi@crystalgroup.io',  'Frontend Engineer',          'Engineering',      'Sarah Chen', '#047857'),
  ('emp-06', 'Elena Rostova',   'elena.rostova@crystalgroup.io',   'QA & Release Lead',          'Engineering',      'Sarah Chen', '#be123c'),
  ('emp-07', 'Marcus Vance',    'marcus.vance@crystalgroup.io',    'Operations Specialist',      'Operations',       'Sarah Chen', '#b45309'),
  ('emp-08', 'Sofia Alvarez',   'sofia.alvarez@crystalgroup.io',   'Customer Success Lead',      'Customer Success', 'Sarah Chen', '#0f766e'),
  ('emp-09', 'Daniel Kim',      'daniel.kim@crystalgroup.io',      'Data Analyst',               'Product',          'Sarah Chen', '#1d4ed8'),
  ('emp-10', 'Hannah Brooks',   'hannah.brooks@crystalgroup.io',   'UX Researcher',              'Design',           'Sarah Chen', '#6d28d9'),
  ('emp-11', 'Rohan Mehta',     'rohan.mehta@crystalgroup.io',     'DevOps Engineer',            'Engineering',      'Sarah Chen', '#0e7490'),
  ('emp-12', 'Chloe Dubois',    'chloe.dubois@crystalgroup.io',    'Account Manager',            'Customer Success', 'Sarah Chen', '#9f1239'),
  ('emp-13', 'Ethan Wright',    'ethan.wright@crystalgroup.io',    'Junior Frontend Engineer',   'Engineering',      'Sarah Chen', '#15803d'),
  ('emp-14', 'Zara Hassan',     'zara.hassan@crystalgroup.io',     'People & Ops Coordinator',   'Operations',       'Sarah Chen', '#a16207'),
  ('emp-15', 'Lucas Bernard',   'lucas.bernard@crystalgroup.io',   'Solutions Engineer',         'Customer Success', 'Sarah Chen', '#1e40af'),
  ('emp-16', 'Ananya Rao',      'ananya.rao@crystalgroup.io',      'Mobile Engineer',            'Engineering',      'Sarah Chen', '#0f766e'),
  ('emp-17', 'Owen Gallagher',  'owen.gallagher@crystalgroup.io',  'Finance & Ops Analyst',      'Operations',       'Sarah Chen', '#4d7c0f'),
  ('emp-18', 'Nadia Kowalski',  'nadia.kowalski@crystalgroup.io',  'Brand & Visual Designer',    'Design',           'Sarah Chen', '#7e22ce'),
  ('emp-19', 'Tariq Al-Mansoor','tariq.mansoor@crystalgroup.io',   'Support Engineer',           'Customer Success', 'Sarah Chen', '#0369a1'),
  ('emp-20', 'Grace Liu',       'grace.liu@crystalgroup.io',       'Associate Product Manager',  'Product',          'Sarah Chen', '#be185d')
on conflict (id) do update
  set name = excluded.name,
      email = excluded.email,
      role = excluded.role,
      department = excluded.department,
      manager_name = excluded.manager_name,
      avatar_color = excluded.avatar_color;

-- 4. Seed realistic multi-month check-in history relative to CURRENT_DATE
--    * 3 prior months (M-3, M-2, M-1) populated for trend analysis
--    * Current month (M0) completed for 7 employees, leaving 13 pending review
with months as (
  select
    to_char(date_trunc('month', CURRENT_DATE) - interval '3 months', 'YYYY-MM') as m3,
    to_char(date_trunc('month', CURRENT_DATE) - interval '2 months', 'YYYY-MM') as m2,
    to_char(date_trunc('month', CURRENT_DATE) - interval '1 month',  'YYYY-MM') as m1,
    to_char(date_trunc('month', CURRENT_DATE),                       'YYYY-MM') as m0,
    date_trunc('month', CURRENT_DATE) - interval '3 months' + interval '24 days' as t3,
    date_trunc('month', CURRENT_DATE) - interval '2 months' + interval '24 days' as t2,
    date_trunc('month', CURRENT_DATE) - interval '1 month'  + interval '24 days' as t1,
    date_trunc('month', CURRENT_DATE)                       + interval '5 days'  as t0
),
seed_rows (eid, ename, rm, oq, att, tw, cmt, ts) as (
  -- Aarav Patel (High & rising star)
  select 'emp-01' as eid, 'Aarav Patel' as ename, m.m3 as rm, 4, 5, 4, 'Shipped the billing webhook rewrite cleanly ahead of sprint close. Solid async updates in Slack.', m.t3 as ts from months m
  union all
  select 'emp-01', 'Aarav Patel', m.m2, 5, 5, 4, 'Led the API latency optimization (p95 down 38%). Paired patiently with Ethan on React state debugging.', m.t2 from months m
  union all
  select 'emp-01', 'Aarav Patel', m.m1, 5, 5, 5, 'Exemplary month — unblocked the payment release and ran two crisp architecture walkthroughs for the team.', m.t1 from months m
  union all
  select 'emp-01', 'Aarav Patel', m.m0, 5, 5, 5, 'Consistent anchor for Engineering. Zero regressions on the Q4 launch and proactive mentoring across pods.', m.t0 from months m

  -- Maya Lin (Strong designer, steady)
  union all
  select 'emp-02', 'Maya Lin', m.m3, 4, 4, 5, 'Delivered mobile checkout prototypes with clear edge-case specs. Great facilitation during design critiques.', m.t3 from months m
  union all
  select 'emp-02', 'Maya Lin', m.m2, 5, 4, 5, 'Design system token cleanup reduced frontend handoff back-and-forth noticeably.', m.t2 from months m
  union all
  select 'emp-02', 'Maya Lin', m.m1, 5, 5, 5, 'Best sprint yet — user testing synthesis directly shaped the new onboarding flow.', m.t1 from months m

  -- Liam O'Connor (Strong technical output, slight dip in attendance/teamwork recently -> good coaching candidate)
  union all
  select 'emp-03', 'Liam O''Connor', m.m3, 4, 4, 4, 'Reliable database migration work. Good collaboration with QA during staging verification.', m.t3 from months m
  union all
  select 'emp-03', 'Liam O''Connor', m.m2, 4, 3, 3, 'Code quality stayed high, though missed two morning standups and delayed PR review responses.', m.t2 from months m
  union all
  select 'emp-03', 'Liam O''Connor', m.m1, 3, 2, 3, 'Queue worker fix worked well once merged, but late starts and slow handoffs with Product caused friction.', m.t1 from months m

  -- Priya Nair (Steady high performer)
  union all
  select 'emp-04', 'Priya Nair', m.m3, 5, 5, 4, 'Clear PRD scoping kept engineering focused through a tight release window.', m.t3 from months m
  union all
  select 'emp-04', 'Priya Nair', m.m2, 4, 5, 5, 'Handled scope trade-offs transparently with stakeholders; strong cross-functional alignment.', m.t2 from months m
  union all
  select 'emp-04', 'Priya Nair', m.m1, 5, 5, 5, 'Synthesized 18 customer interviews into a sharp Q1 roadmap without adding team thrash.', m.t1 from months m
  union all
  select 'emp-04', 'Priya Nair', m.m0, 5, 5, 5, 'Kicked off December planning seamlessly and kept launch checklists transparent for all 20 folks.', m.t0 from months m

  -- Noah Takahashi (Improving trajectory)
  union all
  select 'emp-05', 'Noah Takahashi', m.m3, 3, 4, 3, 'Good UI polish on settings pages, though PRs needed multiple rounds on accessibility checks.', m.t3 from months m
  union all
  select 'emp-05', 'Noah Takahashi', m.m2, 4, 4, 4, 'Picked up keyboard-navigation standards quickly and volunteered to document component patterns.', m.t2 from months m
  union all
  select 'emp-05', 'Noah Takahashi', m.m1, 4, 5, 5, 'Zero-bug dashboard table refactor and super responsive when Customer Success flagged a Safari issue.', m.t1 from months m
  union all
  select 'emp-05', 'Noah Takahashi', m.m0, 5, 5, 4, 'Strong momentum continues; shipped the timeline view smoothly with clean responsive behavior.', m.t0 from months m

  -- Elena Rostova
  union all
  select 'emp-06', 'Elena Rostova', m.m3, 5, 5, 4, 'Caught two critical auth edge cases before production deploy. Thorough regression notes.', m.t3 from months m
  union all
  select 'emp-06', 'Elena Rostova', m.m2, 4, 5, 4, 'Automated smoke suite cut release verification time in half.', m.t2 from months m
  union all
  select 'emp-06', 'Elena Rostova', m.m1, 5, 5, 5, 'Partnered closely with Engineering to reproduce flaky tests and turn them into deterministic checks.', m.t1 from months m

  -- Marcus Vance (Low scorer needing improvement actions!)
  union all
  select 'emp-07', 'Marcus Vance', m.m3, 3, 3, 3, 'Vendor onboarding checklist completed, though several follow-ups slipped past agreed SLA.', m.t3 from months m
  union all
  select 'emp-07', 'Marcus Vance', m.m2, 2, 3, 2, 'Two procurement requests stalled due to missing status updates to Finance and Operations.', m.t2 from months m
  union all
  select 'emp-07', 'Marcus Vance', m.m1, 2, 2, 2, 'Missed weekly ops sync twice without advance notice and left asset inventory sheet out of date. Needs structured weekly check-ins.', m.t1 from months m

  -- Sofia Alvarez
  union all
  select 'emp-08', 'Sofia Alvarez', m.m3, 5, 5, 5, 'Maintained 98% CSAT while onboarding 4 enterprise accounts smoothly.', m.t3 from months m
  union all
  select 'emp-08', 'Sofia Alvarez', m.m2, 5, 4, 5, 'Escalated renewal risks early with concrete Product context.', m.t2 from months m
  union all
  select 'emp-08', 'Sofia Alvarez', m.m1, 5, 5, 5, 'Created the customer health playbook now used across the whole CS pod.', m.t1 from months m
  union all
  select 'emp-08', 'Sofia Alvarez', m.m0, 5, 5, 5, 'Closed out two at-risk renewals with thoughtful executive QBR decks.', m.t0 from months m

  -- Daniel Kim
  union all
  select 'emp-09', 'Daniel Kim', m.m3, 4, 5, 4, 'Clean funnel attribution dashboard; SQL queries are well-documented.', m.t3 from months m
  union all
  select 'emp-09', 'Daniel Kim', m.m2, 4, 4, 4, 'Fast turnaround on cohort retention cuts for Product leadership.', m.t2 from months m
  union all
  select 'emp-09', 'Daniel Kim', m.m1, 4, 5, 4, 'Reliable insights and helpful walkthroughs during Monday metrics review.', m.t1 from months m

  -- Hannah Brooks
  union all
  select 'emp-10', 'Hannah Brooks', m.m3, 4, 5, 5, 'Ran 10 usability sessions on schedule with actionable video clips.', m.t3 from months m
  union all
  select 'emp-10', 'Hannah Brooks', m.m2, 5, 5, 4, 'Research repository tagging made past findings effortless for PMs to search.', m.t2 from months m
  union all
  select 'emp-10', 'Hannah Brooks', m.m1, 4, 4, 5, 'Great co-facilitation with Maya on concept validation workshops.', m.t1 from months m

  -- Rohan Mehta
  union all
  select 'emp-11', 'Rohan Mehta', m.m3, 4, 4, 4, 'Zero-downtime Postgres minor upgrade completed cleanly.', m.t3 from months m
  union all
  select 'emp-11', 'Rohan Mehta', m.m2, 5, 4, 4, 'CI build times dropped from 9m to 4m after Docker layer caching work.', m.t2 from months m
  union all
  select 'emp-11', 'Rohan Mehta', m.m1, 4, 5, 4, 'Solid on-call coverage and clear postmortem write-up after brief CDN spike.', m.t1 from months m
  union all
  select 'emp-11', 'Rohan Mehta', m.m0, 4, 5, 5, 'Proactively tightened staging secrets rotation and helped unblock deploy previews.', m.t0 from months m

  -- Chloe Dubois
  union all
  select 'emp-12', 'Chloe Dubois', m.m3, 4, 4, 4, 'Steady renewal cadence and warm client rapport.', m.t3 from months m
  union all
  select 'emp-12', 'Chloe Dubois', m.m2, 3, 4, 4, 'Account notes in CRM were a bit sparse during mid-month rush; recovery by month-end was good.', m.t2 from months m
  union all
  select 'emp-12', 'Chloe Dubois', m.m1, 4, 5, 4, 'Back on track with crisp CRM hygiene and proactive QBR prep.', m.t1 from months m

  -- Ethan Wright (Junior ramping up — low early, improving!)
  union all
  select 'emp-13', 'Ethan Wright', m.m3, 2, 4, 4, 'Eager attitude and punctual, though PRs required heavy rework on TypeScript types and edge states.', m.t3 from months m
  union all
  select 'emp-13', 'Ethan Wright', m.m2, 3, 4, 4, 'Noticeable progress after pairing with Aarav; fewer review cycles needed on form validation.', m.t2 from months m
  union all
  select 'emp-13', 'Ethan Wright', m.m1, 3, 5, 5, 'Shipped two customer-facing bug fixes independently and asked thoughtful questions in standup.', m.t1 from months m

  -- Zara Hassan
  union all
  select 'emp-14', 'Zara Hassan', m.m3, 4, 5, 5, 'Smooth onboarding for two new hires; warm and organized.', m.t3 from months m
  union all
  select 'emp-14', 'Zara Hassan', m.m2, 5, 5, 5, 'Coordinated team offsite logistics under budget with great feedback.', m.t2 from months m
  union all
  select 'emp-14', 'Zara Hassan', m.m1, 4, 5, 5, 'Consistent attendance and keeps weekly team rituals running smoothly.', m.t1 from months m
  union all
  select 'emp-14', 'Zara Hassan', m.m0, 5, 5, 5, 'Rolled out the year-end check-in schedule clearly across all departments.', m.t0 from months m

  -- Lucas Bernard
  union all
  select 'emp-15', 'Lucas Bernard', m.m3, 4, 4, 4, 'Strong technical demos; helped close a mid-market pilot.', m.t3 from months m
  union all
  select 'emp-15', 'Lucas Bernard', m.m2, 4, 4, 3, 'Demo prep was sharp, though custom script workarounds were not always shared back with Engineering.', m.t2 from months m
  union all
  select 'emp-15', 'Lucas Bernard', m.m1, 4, 4, 4, 'Started logging integration patterns in Notion so Engineering can prioritize reusable fixes.', m.t1 from months m

  -- Ananya Rao
  union all
  select 'emp-16', 'Ananya Rao', m.m3, 4, 5, 4, 'Fixed iOS push notification background bug reliably.', m.t3 from months m
  union all
  select 'emp-16', 'Ananya Rao', m.m2, 5, 5, 4, 'Clean offline-sync implementation and thorough device testing.', m.t2 from months m
  union all
  select 'emp-16', 'Ananya Rao', m.m1, 4, 5, 5, 'Supported QA on release candidate builds and documented mobile crash triage.', m.t1 from months m

  -- Owen Gallagher
  union all
  select 'emp-17', 'Owen Gallagher', m.m3, 4, 4, 4, 'Monthly expense close completed on time with zero audit flags.', m.t3 from months m
  union all
  select 'emp-17', 'Owen Gallagher', m.m2, 3, 4, 3, 'Budget variance report arrived a day late; model formulas needed double-checking.', m.t2 from months m
  union all
  select 'emp-17', 'Owen Gallagher', m.m1, 4, 4, 4, 'Added automated reconciliation checks so variance close hit deadline cleanly.', m.t1 from months m

  -- Nadia Kowalski
  union all
  select 'emp-18', 'Nadia Kowalski', m.m3, 5, 4, 4, 'Refreshed Crystal Group pitch deck and social templates with high craft.', m.t3 from months m
  union all
  select 'emp-18', 'Nadia Kowalski', m.m2, 4, 5, 5, 'Fast turnaround on launch illustrations and helpful feedback in design jam.', m.t2 from months m
  union all
  select 'emp-18', 'Nadia Kowalski', m.m1, 5, 4, 5, 'Cohesive visual language for the annual report microsite.', m.t1 from months m

  -- Tariq Al-Mansoor (Needs attendance/output support)
  union all
  select 'emp-19', 'Tariq Al-Mansoor', m.m3, 3, 3, 4, 'Kind and patient with customers on live chat, though ticket resolution time ran slow.', m.t3 from months m
  union all
  select 'emp-19', 'Tariq Al-Mansoor', m.m2, 3, 2, 4, 'Missed two early shift handoffs; escalation notes were sometimes incomplete.', m.t2 from months m
  union all
  select 'emp-19', 'Tariq Al-Mansoor', m.m1, 2, 3, 3, 'Struggled with Tier-2 API log triage and fell behind on ticket backlog during peak hours.', m.t1 from months m

  -- Grace Liu
  union all
  select 'emp-20', 'Grace Liu', m.m3, 4, 5, 4, 'Strong sprint grooming notes and clear acceptance criteria.', m.t3 from months m
  union all
  select 'emp-20', 'Grace Liu', m.m2, 4, 5, 5, 'Coordinated bug bash across Design and Engineering smoothly.', m.t2 from months m
  union all
  select 'emp-20', 'Grace Liu', m.m1, 4, 5, 5, 'Owned the notification preferences spec end-to-end with great stakeholder updates.', m.t1 from months m
  union all
  select 'emp-20', 'Grace Liu', m.m0, 5, 5, 5, 'Delivered crisp launch readiness metrics and gathered rapid post-release feedback.', m.t0 from months m
)
insert into public.reviews (
  employee_id,
  employee_name,
  review_month,
  output_quality,
  attendance,
  teamwork,
  comment,
  reviewer_name,
  created_at,
  updated_at
)
select
  eid,
  ename,
  rm,
  oq,
  att,
  tw,
  cmt,
  'Sarah Chen',
  ts,
  ts
from seed_rows
on conflict (employee_id, review_month) do nothing;
